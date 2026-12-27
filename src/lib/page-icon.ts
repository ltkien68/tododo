// A page icon is stored as "lucide-name" or "lucide-name:color".
export const ICON_COLORS = ["gray", "blue", "green", "yellow", "red", "purple"] as const;
export type IconColor = (typeof ICON_COLORS)[number];

export const ICON_VALUE = /^[a-z0-9-]{1,60}(:(blue|green|yellow|red|purple))?$/;

export function parseIcon(value: string) {
  const [name, color = "gray"] = value.split(":");
  return { name, color: color as IconColor };
}

export const formatIcon = (name: string, color: IconColor) => (color === "gray" ? name : `${name}:${color}`);

const names = (list: string) => list.split(" ");

export const ICON_GROUPS = [
  { key: "people", label: "Con người", tab: "smile", icons: names("smile laugh meh frown angry annoyed user users user-round user-plus user-check user-x baby person-standing accessibility hand thumbs-up thumbs-down handshake heart heart-crack heart-pulse brain ear eye bone skull ghost bot venetian-mask graduation-cap glasses footprints speech message-circle") },
  { key: "nature", label: "Thiên nhiên", tab: "leaf", icons: names("leaf sprout flower flower-2 tree-pine tree-deciduous tree-palm clover sun moon star cloud cloud-rain cloud-snow cloud-lightning snowflake wind flame droplet waves mountain earth bug bird cat dog fish rabbit squirrel turtle snail rat paw-print shell feather rainbow") },
  { key: "food", label: "Đồ ăn", tab: "pizza", icons: names("pizza coffee cup-soda wine beer martini milk utensils chef-hat soup salad sandwich croissant cake cake-slice cookie candy ice-cream-cone donut popcorn apple banana cherry grape citrus carrot egg beef drumstick ham wheat lollipop") },
  { key: "activity", label: "Hoạt động", tab: "volleyball", icons: names("volleyball dumbbell bike trophy medal award target goal dice-5 gamepad-2 joystick puzzle swords music headphones mic guitar piano drum palette brush camera film clapperboard popcorn party-popper gift tent ticket book-open") },
  { key: "travel", label: "Du lịch", tab: "plane", icons: names("plane car bus train-front tram-front ship sailboat rocket fuel map map-pin compass navigation signpost luggage backpack house building building-2 hotel school hospital church castle factory store warehouse landmark ferris-wheel umbrella globe bed") },
  { key: "objects", label: "Đồ vật", tab: "box", icons: names("box package briefcase book book-marked notebook-pen library newspaper file-text folder clipboard-list paperclip pin pencil pen-tool ruler scissors calculator calendar clock alarm-clock timer lightbulb lamp key lock shield wrench hammer settings laptop monitor smartphone keyboard cpu database server wifi battery-charging mail inbox phone bell megaphone wallet banknote piggy-bank credit-card shopping-cart shopping-bag tag pill syringe stethoscope flask-conical microscope telescope atom dna magnet anchor") },
  { key: "symbols", label: "Ký hiệu", tab: "shapes", icons: names("circle square triangle hexagon octagon diamond shapes check circle-check circle-x circle-alert circle-help info ban plus minus x arrow-up arrow-right arrow-down arrow-left move refresh-cw repeat infinity hash at-sign percent dollar-sign zap sparkles bookmark flag bug code terminal link list list-checks layers layout-grid chart-column chart-line chart-pie trending-up activity power recycle") },
];

/** Vietnamese words (without tone marks) for the icons people look for most. */
export const ICON_ALIASES: Record<string, string> = {
  nha: "house", sach: "book", but: "pen", lich: "calendar", gio: "clock", tien: "banknote wallet", tim: "heart", sao: "star", cay: "tree leaf",
  hoa: "flower", nguoi: "user person", may: "cloud", mua: "rain", nang: "sun", trang: "moon", lua: "flame", nuoc: "droplet", xe: "car bus bike",
  "may bay": "plane", "an": "utensils pizza", "ca phe": "coffee", nhac: "music", anh: "camera image", phim: "film", game: "gamepad",
  thu: "mail", "dien thoai": "phone", khoa: "lock key", ma: "ghost", meo: "cat", cho: "dog", ca: "fish", chim: "bird", "ghi chu": "note",
  "tai lieu": "file", "thu muc": "folder", "muc tieu": "target goal", "y tuong": "lightbulb", "cong viec": "briefcase", "hoc": "graduation school book",
};
