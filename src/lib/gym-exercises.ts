export type Exercise = { id: string; name: string; muscle: string; steps: string[]; note: string };

// Ảnh đặt trong public/gym: <id>.jpg là hình minh họa, <id>-1.jpg… là hình từng bước
export const EXERCISES: Exercise[] = [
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

const BY_ID = new Map(EXERCISES.map((exercise) => [exercise.id, exercise]));
export const findExercise = (id: string) => BY_ID.get(id);
export const exerciseById = (id: string) => BY_ID.get(id)!;
export const MUSCLES = [...new Set(EXERCISES.map((exercise) => exercise.muscle))];
