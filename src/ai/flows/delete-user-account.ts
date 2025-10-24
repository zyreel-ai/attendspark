'use server';
/**
 * @fileOverview A flow for deleting a user account and all associated data.
 *
 * - deleteUserAccount - Deletes a user from Firebase Authentication.
 * - DeleteUserAccountInput - The input type for the deleteUserAccount function.
 * - DeleteUserAccountOutput - The return type for the deleteUserAccount function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps } from 'firebase-admin/app';

const DeleteUserAccountInputSchema = z.object({
  userId: z.string().describe('The UID of the user to delete.'),
});
export type DeleteUserAccountInput = z.infer<typeof DeleteUserAccountInputSchema>;

const DeleteUserAccountOutputSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
export type DeleteUserAccountOutput = z.infer<typeof DeleteUserAccountOutputSchema>;


if (getApps().length === 0) {
    initializeApp();
}

export async function deleteUserAccount(
  input: DeleteUserAccountInput
): Promise<DeleteUserAccountOutput> {
  return deleteUserAccountFlow(input);
}

const deleteUserAccountFlow = ai.defineFlow(
  {
    name: 'deleteUserAccountFlow',
    inputSchema: DeleteUserAccountInputSchema,
    outputSchema: DeleteUserAccountOutputSchema,
  },
  async (input) => {
    try {
      await getAuth().deleteUser(input.userId);
      // In a real app, you would also delete user data from Firestore, Storage, etc.
      // This is a simplified example.
      return { success: true, message: 'User account deleted successfully.' };
    } catch (error: any) {
      console.error('Failed to delete user:', error);
      return { success: false, message: `Failed to delete user: ${error.message}` };
    }
  }
);
