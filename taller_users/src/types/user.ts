export interface User {
    userId: string;
    email: string;
    password?: string; // Opcional porque lo borramos antes de devolverlo
    name: string;
    role: 'buyer' | 'seller';
    createdAt: string;
    updatedAt: string;
}