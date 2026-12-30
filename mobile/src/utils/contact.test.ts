import { Linking } from 'react-native';
import { callShop, openWhatsApp } from './contact';

const openURL = jest.spyOn(Linking, 'openURL');

test('opens WhatsApp with the whole message', async () => {
  openURL.mockResolvedValue();
  const message = 'Kurti & Trousers #1\nபுடவை 🌹 50%';
  await expect(openWhatsApp('919876543210', message)).resolves.toBe(true);
  const url = new URL(openURL.mock.calls[0][0]);
  expect(url.origin + url.pathname).toBe('https://wa.me/919876543210');
  expect(url.searchParams.get('text')).toBe(message);
  expect(url.hash).toBe('');
});

test('opens a chat without a message, and a phone call', async () => {
  openURL.mockResolvedValue();
  await openWhatsApp('919876543210');
  expect(openURL).toHaveBeenLastCalledWith('https://wa.me/919876543210');
  await callShop('+919876543210');
  expect(openURL).toHaveBeenLastCalledWith('tel:+919876543210');
});

test('says when nothing could open the link', async () => {
  openURL.mockRejectedValue(new Error('No app'));
  await expect(openWhatsApp('919876543210', 'Hello')).resolves.toBe(false);
});
