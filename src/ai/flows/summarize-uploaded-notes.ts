'use server';

/**
 * @fileOverview A flow that summarizes uploaded notes, including equations, formulas, and code snippets.
 *
 * - summarizeUploadedNotes - A function that handles the summarization process.
 * - SummarizeUploadedNotesInput - The input type for the summarizeUploadedNotes function.
 * - SummarizeUploadedNotesOutput - The return type for the summarizeUploadedNotes function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeUploadedNotesInputSchema = z.object({
  noteContent: z
    .string()
    .describe('The content of the uploaded note as a string.'),
});
export type SummarizeUploadedNotesInput = z.infer<
  typeof SummarizeUploadedNotesInputSchema
>;

const SummarizeUploadedNotesOutputSchema = z.object({
  summary: z
    .string()
    .describe('A concise summary of the uploaded note, including summaries of equations, formulas, and code snippets if present.'),
});
export type SummarizeUploadedNotesOutput = z.infer<
  typeof SummarizeUploadedNotesOutputSchema
>;

export async function summarizeUploadedNotes(
  input: SummarizeUploadedNotesInput
): Promise<SummarizeUploadedNotesOutput> {
  return summarizeUploadedNotesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeUploadedNotesPrompt',
  input: {schema: SummarizeUploadedNotesInputSchema},
  output: {schema: SummarizeUploadedNotesOutputSchema},
  prompt: `You are an expert summarizer, skilled at providing concise and informative summaries of documents.

  Please provide a summary of the following note content, including summaries of any equations, formulas, or code snippets present. Focus on conveying the key information and concepts in a clear and easily understandable manner.

  Note Content: {{{noteContent}}}`,
});

const summarizeUploadedNotesFlow = ai.defineFlow(
  {
    name: 'summarizeUploadedNotesFlow',
    inputSchema: SummarizeUploadedNotesInputSchema,
    outputSchema: SummarizeUploadedNotesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
