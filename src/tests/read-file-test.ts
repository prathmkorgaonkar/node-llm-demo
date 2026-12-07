
import { readFile } from 'node:fs/promises';

async function readFileData(): Promise<string> {
  const data = await readFile('./data.txt', {
    encoding: 'utf8'
  });

  console.log(data);

  return data;
}

readFileData().catch((error) => {
  console.error('Error reading file:', error);
});
