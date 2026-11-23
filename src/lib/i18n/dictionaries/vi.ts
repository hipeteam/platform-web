export const vi = {
  common: {
    confirm: 'Xác nhận',
    cancel: 'Hủy',
    save: 'Lưu',
    saving: 'Đang lưu…',
    processing: 'Đang xử lý…',
    retry: 'Thử lại',
    closeDialog: 'Đóng hộp thoại',
    home: 'Trang chủ',
    lightMode: 'Chế độ sáng',
    darkMode: 'Chế độ tối',
    switchToLight: 'Chuyển sang chế độ sáng',
    switchToDark: 'Chuyển sang chế độ tối',
    switchToEn: 'Chuyển sang Tiếng Anh (English)',
    switchToVi: 'Chuyển sang Tiếng Việt (Vietnamese)',
    toggleLanguageTooltip: 'Đổi ngôn ngữ (Hiện tại: Tiếng Việt • Bấm để sang EN)',
    toggleLanguageAria: 'Đổi ngôn ngữ',
  },
  nav: {
    daylightLabel: 'Nhịp sống ngày mới',
    daylightShort: 'Nhịp sống',
    gamesLabel: 'Trung tâm trò chơi',
    gamesShort: 'Trò chơi',
    hubLabel: 'Kho tiện ích',
    hubShort: 'Tiện ích',
    adminLabel: 'Quản trị hệ thống',
    adminShort: 'Quản trị',
  },
  ui: {
    loadingDefault: 'Đang tải…',
    emptyDefault: 'Chưa có dữ liệu.',
    errorDefault: 'Không thể tải dữ liệu.',
    unauthorizedDefault: 'Bạn không có quyền truy cập mục này.',
    typeToConfirm: 'Nhập "{text}" để xác nhận',
    discardTitle: 'Bỏ thay đổi?',
    discardDescription: 'Bạn có thay đổi chưa lưu. Đóng hộp thoại sẽ mất các thay đổi này.',
    discardConfirm: 'Bỏ thay đổi',
    discardCancel: 'Tiếp tục sửa',
  },
  route: {
    errorBadge: 'LỖI {status} • {label}',
    notFoundTitle: 'Không tìm thấy trang yêu cầu',
    notFoundMessage:
      'Đường dẫn bạn truy cập có thể đã được chuyển dời, đổi tên hoặc tạm thời chưa khả dụng trong phiên bản này.',
    notFoundShortMessage:
      'Đường dẫn bạn truy cập có thể đã được chuyển dời, đổi tên hoặc tạm thời chưa khả dụng.',
    systemErrorTitle: 'Hệ thống phát sinh sự cố bất ngờ',
    systemErrorMessage:
      'Ứng dụng đã ghi nhận lỗi cục bộ và đã cách ly phiên làm việc để bảo toàn dữ liệu của bạn.',
    backHome: 'Trở về trang chủ',
    exploreGames: 'Khám phá trò chơi',
  },
  bonkimalsGuard: {
    title: 'Tham gia phòng Bonkimals',
    description:
      'Đăng nhập để dùng tài khoản của bạn, hoặc vào phòng ngay với tư cách Khách.',
    signInCta: 'Đăng nhập / Đăng ký',
    joinGuestCta: 'Vào phòng với tư cách Khách',
  },
} as const;

export type ViDictionary = typeof vi;
