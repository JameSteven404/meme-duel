// Cấu hình ICE cho WebRTC (spec mục 5). Để riêng một file để đổi TURN mà không đụng code mạng.
// STUN: công khai, miễn phí, chỉ giúp hai máy tự thấy địa chỉ công khai của nhau (đa số mạng nhà là đủ).
// TURN: Open Relay Project của Metered (https://www.metered.ca/tools/openrelay/), gói free ~20 GB/tháng
// dùng chung cho mọi người dùng thông tin công khai này. Hết hạn mức thì ai sau NAT đối xứng (hay gặp ở 4G,
// mạng công ty) sẽ không vào được phòng; đổi sang tài khoản Metered free riêng bằng cách sửa username/credential.
// Thông tin TURN để công khai là chấp nhận được với gói free (người dùng đã đồng ý).
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  {
    urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'],
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];
