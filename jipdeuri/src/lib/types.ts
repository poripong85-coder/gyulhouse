export type Rect = [number, number, number, number];
export type Fx = 'look' | 'light' | 'steam' | 'water' | 'chime' | 'eat' | 'open' | 'rest';
export type Spot = { name: string; r: Rect; say: string; fx: Fx };
export type Scene = { type: 'ops'; draw: string } | { type: 'pixels'; palette: string[]; data: string } | { type: 'home'; id: string };
export type RoomArt = { where: string; line: string; hint: string; alt: string; tags: string[]; stand: number; spots: Spot[]; scene: Scene; leaf?: Rect; hinge?: 'left' | 'right'; color?: string };
/* 사진에 맞춘 현관문. leaf는 그림 속 문짝 자리예요. */
export type Door = { scene: Scene; leaf: Rect; hinge: 'left' | 'right'; color?: string; wear?: Wear };
/* 꾸미기 상점에서 산 물건 중 지금 달아 둔 것 */
export type Wear = { wreath?: string; top?: string; side?: string; hat?: string; neck?: string };
export type Guide = { kind: string; name: string; color: string };
export type HouseConfig = { owner?: string; sub: string; door: 'apt' | 'house' | 'wood' | 'photo'; home: string; guide: Guide; ending: string; wear?: Wear; fixed?: boolean };
export type House = { name: string; owner?: string; sub: string; door: Door | null; home: string; guide: Guide; ending: string; wear?: Wear; rooms: (RoomArt & { id: string; name: string })[] };
export type RoomView = { id: string; name: string; memo: string; status: 'photo' | 'drawing' | 'done' | 'failed'; error: string; hasPhoto: boolean; hidden: boolean; draws: number; left: number; art: RoomArt | null };
export type HouseView = { id: string; slug: string; name: string; status: 'draft' | 'open'; roomsMax: number; taste: boolean; locked: boolean; entry: boolean; expires: number; config: HouseConfig; rooms: RoomView[]; door: RoomView | null };
