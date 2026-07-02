import { ConfidentialClientApplication } from '@azure/msal-node';
import { Client } from '@microsoft/microsoft-graph-client';
import 'isomorphic-fetch';

const msalConfig = {
  auth: {
    clientId: process.env.AZURE_CLIENT_ID!,
    clientSecret: process.env.AZURE_CLIENT_SECRET!,
    authority: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}`,
  },
};

let graphClient: Client | null = null;

async function getGraphClient(): Promise<Client> {
  if (graphClient) return graphClient;
  const cca = new ConfidentialClientApplication(msalConfig);
  const tokenResponse = await cca.acquireTokenByClientCredential({
    scopes: ['https://graph.microsoft.com/.default'],
  });
  graphClient = Client.init({
    authProvider: (done) => done(null, tokenResponse!.accessToken),
  });
  return graphClient;
}

export async function sendEmail(to: string, subject: string, htmlBody: string) {
  try {
    const client = await getGraphClient();
    await client.api(`/users/${process.env.AZURE_SENDER_EMAIL}/sendMail`).post({
      message: {
        subject,
        body: { contentType: 'HTML', content: htmlBody },
        toRecipients: [{ emailAddress: { address: to } }],
      },
    });
    console.log(`[Email] Sent to ${to}: ${subject}`);
    return true;
  } catch (err) {
    console.error(`[Email] Failed to send to ${to}:`, err);
    return false;
  }
}
