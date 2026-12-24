import { readClaimRecord } from '../_lib/auth.js';

export default function handler(_req, res) {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const claimed = readClaimRecord();
  res.status(200).json({
    envConfigured: Boolean(envPasscode),
    hasPasscodeConfigured: Boolean(envPasscode) || Boolean(claimed),
  });
}
