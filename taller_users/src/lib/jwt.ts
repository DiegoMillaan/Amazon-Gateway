import * as jwt from 'jsonwebtoken';

export interface TokenPayload {
    userId: string;
    email: string;
    role: string;
}

// Obtenemos los secretos (el de Gateway y el nuevo que creaste para refrescar)
const JWT_SECRET = process.env.JWT_SECRET || 'local-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'local-refresh-secret';

// Genera un token que dura 1 hora
export const generateAccessToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
};

// Genera un token que dura 7 días
export const generateRefreshToken = (payload: TokenPayload): string => {
    return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });
};