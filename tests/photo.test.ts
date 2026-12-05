import {afterEach, beforeEach, expect, test, vi} from 'vitest';
import {photoData} from '../src/lib/photo';

const close = vi.fn();
const decode = vi.fn();
const drawImage = vi.fn();
beforeEach(() => {
  decode.mockResolvedValue({width: 2400, height: 1200, close});
  vi.stubGlobal('createImageBitmap', decode);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({fillRect: vi.fn(), drawImage} as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,dGVzdA==');
});
afterEach(() => {vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks();});
test.each(['image/jpeg', 'image/png', 'image/webp'])('IMG-01 accepts %s and encodes JPEG', async type => {
  expect(await photoData(new File(['fixture'], 'photo', {type}))).toMatch(/^data:image\/jpeg/);
  expect(HTMLCanvasElement.prototype.toDataURL).toHaveBeenCalledWith('image/jpeg', .78);
  expect(close).toHaveBeenCalledOnce();
});
test.each([[2400,1200,1000,500], [1200,2400,500,1000], [400,300,400,300]])('IMG-02/03 %i × %i becomes %i × %i', async (width,height,w,h) => {
  decode.mockResolvedValueOnce({width,height,close});
  await photoData(new File(['x'], 'photo.png', {type:'image/png'}));
  expect(drawImage).toHaveBeenCalledWith(expect.anything(),0,0,w,h);
  const canvas = vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.instances[0];
  expect(canvas.width).toBe(w); expect(canvas.height).toBe(h);
});
test.each(['image/gif','image/svg+xml','text/plain'])('IMG-04 rejects %s before decoding', async type => {
  await expect(photoData(new File(['x'],'bad',{type}))).rejects.toThrow('JPG, PNG или WebP');
  expect(decode).not.toHaveBeenCalled();
});
test.each([0,1])('IMG-05/06 size boundary + %i byte', async extra => {
  const file = new File(['x'], 'photo.png', {type:'image/png'});
  Object.defineProperty(file,'size',{value:12*1024*1024+extra});
  if (extra) {await expect(photoData(file)).rejects.toThrow('12 МБ'); expect(decode).not.toHaveBeenCalled();}
  else {await photoData(file); expect(decode).toHaveBeenCalledWith(file);}
});
test('bitmap is released when canvas is unavailable', async () => {
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null);
  await expect(photoData(new File(['x'],'photo.png',{type:'image/png'}))).rejects.toThrow('обработать');
  expect(close).toHaveBeenCalledOnce();
});
