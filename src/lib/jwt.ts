import * as jwt from 'jsonwebtoken';

export interface JWTPayload {
    userId: string;
    role: string;
}
const JWT_SECRET = process.env.JWT_SECRET || 'local-secret';

export const verifyAccessToken = (token: string): JWTPayload => {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
};