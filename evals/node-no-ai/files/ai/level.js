// 대기질 지수(air index)를 네 단계로 나눈다.
const limits = [[30, "좋음"], [80, "보통"], [150, "나쁨"]];

export function aiLevel({ pm10, pm25 }) {
  const value = Math.max(pm10, pm25 * 2);
  return limits.find(([limit]) => value <= limit)?.[1] ?? "매우 나쁨";
}
