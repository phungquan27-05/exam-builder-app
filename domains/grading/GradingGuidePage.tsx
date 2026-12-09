import { Action } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Row, Rows } from '@/components/common/Surface';
import { openSite } from '@/lib/web';

export function GradingGuidePage() {
  return <Screen detail>
    <BackButton label="Chấm bài" />
    <PageTitle title="Chụp phiếu trả lời" description="Dùng đúng mẫu phiếu tương ứng với kỳ thi." />
    <Rows>
      <Row title="In phiếu từ trang kỳ thi" description="Kiểm tra số câu và số chữ số của mã đề trước khi in." />
      <Row title="Chụp trọn bốn góc" description="Đặt phiếu trên mặt phẳng và đủ sáng. Giữ rõ các ô vuông đen." />
      <Row title="Kiểm tra sau khi đọc" description="Soát lại số báo danh, mã đề và các ô tô mờ trước khi lưu." last />
    </Rows>
    <Action variant="outline" onPress={() => void openSite('/grading')}>Mở Chấm trắc nghiệm trên web</Action>
  </Screen>;
}
