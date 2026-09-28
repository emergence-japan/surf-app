// Open-Meteo は timezone=Asia/Tokyo の場合、時差のない JST 文字列を返す。
// 実行環境のローカルタイムゾーンに解釈させないため、明示的に +09:00 を付ける。
export function asJstTime(time: string): string {
  return /(?:Z|[+-]\d{2}:\d{2})$/.test(time) ? time : `${time}+09:00`;
}

export function jstTimeMs(time: string): number {
  return new Date(asJstTime(time)).getTime();
}
