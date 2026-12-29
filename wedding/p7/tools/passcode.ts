// Gives the hosts of one wedding a new passcode: npm run passcode -- asha-veer
// It is shown here once and only a scrambled copy is stored. Running it again replaces it and signs everybody out.
import { weddings } from '../content/index.ts';
import { prepare } from '../server/db.ts';
import { newPasscode, setPasscode } from '../server/passcode.ts';
import { storage } from '../server/storage.ts';

const wedding = weddings.find(({ slug }) => slug === process.argv[2]);
if (!wedding) {
  console.error(`Which wedding? One of: ${weddings.map(({ slug }) => slug).join(', ')}\nFor example: npm run passcode -- ${weddings[0].slug}`);
  process.exit(1);
}
const db = await prepare(await storage()), passcode = newPasscode();
await setPasscode(db, wedding.slug, passcode);
await db.close();
console.log(`\nPasscode for ${wedding.slug}: ${passcode}\n\nThe replies are at /${wedding.slug}/host/. Write the passcode down now: it cannot be shown again.\n${db.kind === 'sqlite' ? 'It is kept in data/replies.db on this computer.' : 'It is kept in the online database.'}`);
