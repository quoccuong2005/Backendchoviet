import { createHmac } from 'crypto';

export function sortObject(
  obj: Record<string, string>,
): Record<string, string> {
  const str: string[] = [];
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      str.push(encodeURIComponent(key));
    }
  }
  str.sort();

  const sorted: Record<string, string> = {};
  for (let i = 0; i < str.length; i++) {
    sorted[str[i]] = encodeURIComponent(
      obj[decodeURIComponent(str[i])],
    ).replace(/%20/g, '+');
  }
  return sorted;
}

export function signData(data: string, secret: string): string {
  return createHmac('sha512', secret)
    .update(Buffer.from(data, 'utf-8'))
    .digest('hex');
}
