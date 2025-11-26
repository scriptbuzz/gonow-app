export const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return '';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const formatName = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length < 2) return name;
    const firstName = parts[0];
    const lastName = parts.slice(1).join(' '); // Join the rest as last name in case of multiple middle names, or just take the last one?
    // User asked for "first name initial + last name". 
    // "Rabee Zureikat" -> "R. Zureikat"
    // "John Von Neumann" -> "J. Von Neumann" or "J. Neumann"? 
    // Usually "First Initial + Last Name" implies the surname. 
    // Let's assume the last part is the last name for simplicity, or everything after the first name.
    // Let's go with "R. Zureikat" (First Initial + Everything else)

    return `${firstName[0].toUpperCase()}. ${parts.slice(1).join(' ')}`;
};
