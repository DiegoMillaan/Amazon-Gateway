import { APIGatewayTokenAuthorizerEvent, APIGatewayAuthorizerResult } from 'aws-lambda';
import { verifyAccessToken } from '../lib/jwt';

const generarPolitica = (principalId: string, effect: 'Allow' | 'Deny', resource: string, context: any): APIGatewayAuthorizerResult => {
    return {
        principalId: principalId, 
        policyDocument: {
            Version: '2012-10-17',
            Statement: [
                {
                    Action: 'execute-api:Invoke', 
                    Effect: effect,               
                    Resource: resource            
                }
            ]
        },
        context: context 
    };
};

export const authorizer = async (event: APIGatewayTokenAuthorizerEvent): Promise<APIGatewayAuthorizerResult> => {
    try {
        const tokenString = event.authorizationToken;
        if (!tokenString) {
            throw new Error("Unauthorized");
        }

        const token = tokenString.replace(/^Bearer\s+/i, '');

        if (!token) {
            throw new Error("Unauthorized");
        }

        const payload = verifyAccessToken(token);

        return generarPolitica(payload.userId, 'Allow', event.methodArn, {
            userId: payload.userId,
            role: payload.role
        });

    } catch (error) {
        console.error("Error validando el token:", error);
        throw new Error("Unauthorized");
    }
};