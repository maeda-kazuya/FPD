export interface Prefecture {
  /** 都道府県コード（JIS X 0401） */
  code: number
  name: string
  /** 県庁所在地の東経 */
  longitude: number
}

export const PREFECTURES: Prefecture[] = [
  { code: 1, name: '北海道', longitude: 141.35 },
  { code: 2, name: '青森県', longitude: 140.74 },
  { code: 3, name: '岩手県', longitude: 141.15 },
  { code: 4, name: '宮城県', longitude: 140.87 },
  { code: 5, name: '秋田県', longitude: 140.1 },
  { code: 6, name: '山形県', longitude: 140.36 },
  { code: 7, name: '福島県', longitude: 140.47 },
  { code: 8, name: '茨城県', longitude: 140.45 },
  { code: 9, name: '栃木県', longitude: 139.88 },
  { code: 10, name: '群馬県', longitude: 139.06 },
  { code: 11, name: '埼玉県', longitude: 139.65 },
  { code: 12, name: '千葉県', longitude: 140.12 },
  { code: 13, name: '東京都', longitude: 139.69 },
  { code: 14, name: '神奈川県', longitude: 139.64 },
  { code: 15, name: '新潟県', longitude: 139.02 },
  { code: 16, name: '富山県', longitude: 137.21 },
  { code: 17, name: '石川県', longitude: 136.63 },
  { code: 18, name: '福井県', longitude: 136.22 },
  { code: 19, name: '山梨県', longitude: 138.57 },
  { code: 20, name: '長野県', longitude: 138.18 },
  { code: 21, name: '岐阜県', longitude: 136.72 },
  { code: 22, name: '静岡県', longitude: 138.38 },
  { code: 23, name: '愛知県', longitude: 136.91 },
  { code: 24, name: '三重県', longitude: 136.51 },
  { code: 25, name: '滋賀県', longitude: 135.87 },
  { code: 26, name: '京都府', longitude: 135.76 },
  { code: 27, name: '大阪府', longitude: 135.52 },
  { code: 28, name: '兵庫県', longitude: 135.18 },
  { code: 29, name: '奈良県', longitude: 135.83 },
  { code: 30, name: '和歌山県', longitude: 135.17 },
  { code: 31, name: '鳥取県', longitude: 134.24 },
  { code: 32, name: '島根県', longitude: 133.05 },
  { code: 33, name: '岡山県', longitude: 133.93 },
  { code: 34, name: '広島県', longitude: 132.46 },
  { code: 35, name: '山口県', longitude: 131.47 },
  { code: 36, name: '徳島県', longitude: 134.56 },
  { code: 37, name: '香川県', longitude: 134.04 },
  { code: 38, name: '愛媛県', longitude: 132.77 },
  { code: 39, name: '高知県', longitude: 133.53 },
  { code: 40, name: '福岡県', longitude: 130.42 },
  { code: 41, name: '佐賀県', longitude: 130.3 },
  { code: 42, name: '長崎県', longitude: 129.87 },
  { code: 43, name: '熊本県', longitude: 130.74 },
  { code: 44, name: '大分県', longitude: 131.61 },
  { code: 45, name: '宮崎県', longitude: 131.42 },
  { code: 46, name: '鹿児島県', longitude: 130.56 },
  { code: 47, name: '沖縄県', longitude: 127.68 },
]

export const prefectureByCode = (code: number | undefined) => PREFECTURES.find((p) => p.code === code)
