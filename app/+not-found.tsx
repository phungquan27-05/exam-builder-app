import { BackButton, PageTitle, Screen } from '@/components/common/Screen';

export default function NotFound() {
  return <Screen detail><BackButton label="Quay lại" /><PageTitle title="Không tìm thấy trang" description="Đường dẫn này có thể đã thay đổi." /></Screen>;
}
