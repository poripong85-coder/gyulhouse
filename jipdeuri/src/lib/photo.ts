import sharp from 'sharp';
import { Oops } from './http';

/* 사진을 줄이고 다시 저장해요. 이때 찍은 위치 같은 숨은 정보도 함께 지워져요. */
export async function cleanPhoto(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 16e6) throw new Oops(413, '사진이 너무 커요. 15MB보다 작은 사진으로 올려 주세요.');
  const form = await req.formData().catch(() => { throw new Oops(400, '사진을 읽지 못했어요.'); }), f = form.get('photo');
  if (!(f instanceof File) || !f.size) throw new Oops(400, '사진을 골라 주세요.');
  if (f.size > 15e6) throw new Oops(413, '사진이 너무 커요. 15MB보다 작은 사진으로 올려 주세요.');
  try { return { form, jpg: await sharp(Buffer.from(await f.arrayBuffer()), { limitInputPixels: 60e6 }).rotate().resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 84 }).toBuffer() }; }
  catch { throw new Oops(415, '이 사진은 열 수 없어요. JPG나 PNG로 올려 주세요.'); }
}
