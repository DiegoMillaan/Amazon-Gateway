import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";

const lambdaClient = new LambdaClient({});

// Función para invocar otras lambdas de AWS de forma directa
export const invokeLambda = async (functionName: string, payload: any, pathParameters: any = null) => {
    try {
        const eventPayload = {
            body: JSON.stringify(payload),
            pathParameters: pathParameters
        };

        const command = new InvokeCommand({
            FunctionName: functionName,
            Payload: Buffer.from(JSON.stringify(eventPayload))
        });

        const response = await lambdaClient.send(command);
        const resultString = Buffer.from(response.Payload!).toString();
        return JSON.parse(resultString);
    } catch (error) {
        console.error(`Error invocando ${functionName}:`, error);
        return null;
    }
};