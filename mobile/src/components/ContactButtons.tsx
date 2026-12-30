import { useState } from 'react';
import type { Business } from '../api/types';
import { useLanguage } from '../i18n/LanguageProvider';
import { callShop, openWhatsApp } from '../utils/contact';
import { AppText } from './AppText';
import { Button } from './Button';

type Props = { business: Business; kind?: 'primary' | 'secondary' };

/** WhatsApp without a product message, and a phone call. If one cannot open, the number is shown. */
export function ContactButtons({ business, kind = 'primary' }: Props) {
  const { words } = useLanguage();
  const [failed, setFailed] = useState<'whatsAppFailed' | 'callFailed'>();
  return (
    <>
      {failed && (
        <AppText tone="error" accessibilityRole="alert">
          {words[failed].replace('{phone}', business.phoneNumber)}
        </AppText>
      )}
      <Button
        kind={kind} label={words.chatOnWhatsApp} icon="logo-whatsapp"
        onPress={async () => setFailed((await openWhatsApp(business.whatsappNumber)) ? undefined : 'whatsAppFailed')}
      />
      <Button
        kind="secondary" label={words.callUs} icon="call-outline"
        onPress={async () => setFailed((await callShop(business.phoneNumber)) ? undefined : 'callFailed')}
      />
    </>
  );
}
