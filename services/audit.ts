import { db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { User } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

export const logUserLogin = async (
    status: 'SUCCESS' | 'FAILURE',
    userOrEmail: User | FirebaseUser | string,
    failureReason?: string,
    tenantId?: string // Optional override or for FAILURE logs
) => {
    try {
        const { doc, getDoc } = await import('firebase/firestore');
        const browserTime = new Date().toString();
        const userAgent = navigator.userAgent;
        const platform = navigator.platform;

        let userId = 'N/A';
        let userName = 'N/A';
        let userEmail = '';
        let userPhone = '';
        let finalTenantId = tenantId || '';

        if (typeof userOrEmail === 'string') {
            userEmail = userOrEmail;
            if (userOrEmail.startsWith('+') || /^\d+$/.test(userOrEmail)) {
                userPhone = userOrEmail;
                userEmail = '';
            }
        } else if ('uid' in userOrEmail) {
            // Firebase User
            userId = userOrEmail.uid;
            userName = userOrEmail.displayName || 'Unknown';
            userEmail = userOrEmail.email || '';
            userPhone = userOrEmail.phoneNumber || '';

            // Attempt to fetch tenantId from profile if not provided
            if (!finalTenantId) {
                try {
                    const snap = await getDoc(doc(db, 'users', userId));
                    if (snap.exists()) {
                        finalTenantId = snap.data().tenantId || '';
                    }
                } catch (e) {
                    console.warn("Failed to fetch tenantId for audit log", e);
                }
            }
        } else {
            // App User
            userId = (userOrEmail as User).id;
            userName = (userOrEmail as User).name;
            userEmail = (userOrEmail as User).email;
            userPhone = (userOrEmail as User).phoneNumber || '';
            finalTenantId = (userOrEmail as User).tenantId || finalTenantId;
        }

        let ipAddress = 'Unknown';

        const ipProviders = [
            { url: 'https://api.ipify.org?format=json', type: 'json', field: 'ip' },
            { url: 'https://api.seeip.org/jsonip', type: 'json', field: 'ip' },
            { url: 'https://api64.ipify.org?format=json', type: 'json', field: 'ip' },
            { url: 'https://www.cloudflare.com/cdn-cgi/trace', type: 'text', parser: (text: string) => text.split('\n').find(l => l.startsWith('ip='))?.split('=')[1] },
            { url: 'https://ipapi.co/json/', type: 'json', field: 'ip' },
            { url: 'https://ipwho.is/', type: 'json', field: 'ip' }
        ];

        for (const provider of ipProviders) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout per provider

                const response = await fetch(provider.url, {
                    signal: controller.signal,
                    mode: 'cors'
                });
                clearTimeout(timeoutId);

                if (response.ok) {
                    if (provider.type === 'json') {
                        const data = await response.json();
                        if (data && data[provider.field!]) {
                            ipAddress = data[provider.field!];
                            break; // Success!
                        }
                    } else if (provider.type === 'text' && provider.parser) {
                        const text = await response.text();
                        const parsedIp = provider.parser(text);
                        if (parsedIp) {
                            ipAddress = parsedIp;
                            break; // Success!
                        }
                    }
                }
            } catch (e) {
                console.warn(`Failed to fetch IP from ${provider.url}`, e);
                // Continue to next provider
            }
        }

        await addDoc(collection(db, 'app_status'), {
            userId,
            userName,
            userEmail,
            userPhone,
            tenantId: finalTenantId,
            timestamp: serverTimestamp(),
            browserTime,
            userAgent,
            platform,
            ipAddress,
            type: 'LOGIN',
            status,
            failureReason: failureReason || null
        });

        console.log(`Login ${status} logged successfully`);
    } catch (error) {
        console.error('Error logging login:', error);
        // Don't block the user if logging fails
    }
};
