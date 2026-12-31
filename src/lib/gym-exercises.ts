export type Step = { text: string; image: string | null };
/** `image` là Public ID trên Cloudinary. `hidden`: đã xóa khỏi thư viện nhưng lịch cũ vẫn cần tên. */
export type Exercise = { id: string; name: string; muscle: string; steps: Step[]; note: string; image: string | null; hidden: boolean };

export const EXERCISE_LIMITS = { name: 80, muscle: 30, note: 300, step: 300, steps: 8 } as const;

// Cloud name là thông tin công khai; f_auto,q_auto,w_800 để Cloudinary tự nén và thu nhỏ
export const CLOUD_NAME = "s3p2abah";
export const imageUrl = (publicId: string) => `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/f_auto,q_auto,w_800/${publicId}`;

type Seed = { id: string; name: string; muscle: string; steps: string[]; note: string };
const SEEDS: Seed[] = [
  { id: "squat", name: "Squat với đòn tạ", muscle: "Chân", steps: ["Đặt đòn trên cơ cầu vai, chân rộng bằng vai.", "Đẩy hông ra sau, hạ đến khi đùi song song sàn.", "Đạp cả bàn chân để đứng lên."], note: "Không để gối đổ vào trong, giữ lưng thẳng." },
  { id: "deadlift", name: "Deadlift", muscle: "Lưng", steps: ["Đòn sát ống chân, nắm ngay ngoài gối.", "Siết bụng, ưỡn nhẹ ngực.", "Đẩy sàn ra xa, kéo đòn sát người."], note: "Lưng cong là dừng và giảm tạ." },
  { id: "bench", name: "Đẩy ngực ngang", muscle: "Ngực", steps: ["Nằm, ép hai bả vai xuống ghế.", "Hạ đòn chạm giữa ngực.", "Đẩy lên đến khi tay gần thẳng."], note: "Tạ nặng cần người đỡ." },
  { id: "incline", name: "Đẩy tạ đơn ghế dốc", muscle: "Ngực", steps: ["Chỉnh ghế dốc 30 độ.", "Hạ tạ ngang ngực trên.", "Đẩy lên, không va hai tạ."], note: "Ghế càng dốc thì vai càng phải làm nhiều." },
  { id: "ohp", name: "Đẩy vai đứng", muscle: "Vai", steps: ["Đặt đòn ngang xương đòn.", "Siết mông và bụng.", "Đẩy thẳng qua đầu."], note: "Không ngửa lưng để lấy đà." },
  { id: "lateral", name: "Nâng tạ ngang vai", muscle: "Vai", steps: ["Đứng, tạ hai bên hông.", "Nâng đến ngang vai, khuỷu hơi cong.", "Hạ chậm."], note: "Dùng tạ nhẹ, không giật người." },
  { id: "row", name: "Kéo tạ đòn gập người", muscle: "Lưng", steps: ["Gập người khoảng 45 độ.", "Kéo đòn về bụng dưới.", "Hạ có kiểm soát."], note: "Giữ lưng cố định suốt hiệp." },
  { id: "pulldown", name: "Kéo xô trên máy", muscle: "Lưng", steps: ["Nắm rộng hơn vai.", "Kéo khuỷu xuống sát sườn.", "Thả lên chậm."], note: "Không kéo thanh ra sau gáy." },
  { id: "curl", name: "Cuốn tạ tay trước", muscle: "Tay", steps: ["Giữ khuỷu sát thân.", "Cuốn tạ lên.", "Hạ chậm đến thẳng tay."], note: "Không đung đưa lưng." },
  { id: "pushdown", name: "Đè cáp tay sau", muscle: "Tay", steps: ["Kẹp khuỷu sát sườn.", "Đè đến thẳng tay.", "Trả về ngang ngực."], note: "Chỉ cẳng tay chuyển động." },
  { id: "legpress", name: "Đạp đùi", muscle: "Chân", steps: ["Đặt chân rộng bằng vai trên bàn đạp.", "Hạ đến khi gối gập khoảng 90 độ.", "Đạp lên."], note: "Không khóa cứng gối khi đạp hết." },
  { id: "plank", name: "Plank", muscle: "Bụng", steps: ["Chống khuỷu dưới vai.", "Siết bụng và mông.", "Giữ, thở đều (số rep tính bằng giây)."], note: "Hông võng là kết thúc hiệp." },
];

export const DEFAULT_EXERCISES: Exercise[] = SEEDS.map((seed) => ({
  ...seed,
  steps: seed.steps.map((text, index) => ({ text, image: `gym/${seed.id}-${index + 1}` })),
  image: `gym/${seed.id}`,
  hidden: false,
}));

export function mergeExercises(saved: Exercise[]) {
  const byId = new Map([...DEFAULT_EXERCISES, ...saved].map((exercise) => [exercise.id, exercise]));
  return [...byId.values()];
}

/** Lịch có thể trỏ tới mã không còn trong thư viện, khi đó vẫn phải vẽ được. */
export const findExercise = (exercises: Exercise[], id: string): Exercise =>
  exercises.find((exercise) => exercise.id === id) ?? { id, name: "Bài đã xóa", muscle: "Khác", steps: [], note: "", image: null, hidden: true };

export const EXERCISE_ID = /^[a-z0-9-]{1,40}$/;
const IMAGE_ID = /^gym\/[a-z0-9-]{1,80}$/;

function text(value: unknown, max: number, required = true) {
  const trimmed = typeof value === "string" ? value.trim() : null;
  if (trimmed === null || trimmed.length > max || (required && !trimmed)) throw new Error("Invalid text");
  return trimmed;
}
function image(value: unknown) {
  if (value === null) return null;
  if (typeof value !== "string" || !IMAGE_ID.test(value)) throw new Error("Invalid image");
  return value;
}

export function parseExercise({ id, name, muscle, steps, note, image: cover }: Exercise): Exercise {
  if (!EXERCISE_ID.test(id)) throw new Error("Invalid id");
  if (!Array.isArray(steps) || steps.length > EXERCISE_LIMITS.steps) throw new Error("Invalid steps");
  return {
    id,
    name: text(name, EXERCISE_LIMITS.name),
    muscle: text(muscle, EXERCISE_LIMITS.muscle),
    note: text(note, EXERCISE_LIMITS.note, false),
    steps: steps.map((step) => ({ text: text(step.text, EXERCISE_LIMITS.step), image: image(step.image) })),
    image: image(cover),
    hidden: false,
  };
}

export const imagesOf = (exercise: Exercise) => [exercise.image, ...exercise.steps.map((step) => step.image)].filter((id) => id !== null);
