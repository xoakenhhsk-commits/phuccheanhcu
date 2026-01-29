
import React, { useState } from 'react';
import { AppState, RestorationResult } from './types';
import { Button } from './components/Button';
import { ImageComparison } from './components/ImageComparison';
import { restoreImage } from './services/geminiService';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="flex justify-between items-center mb-4 relative z-10">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="relative z-10">
          {children}
        </div>
        <Button onClick={onClose} variant="secondary" className="w-full mt-6 relative z-10">Đóng</Button>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RestorationResult | null>(null);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [showDonate, setShowDonate] = useState(false);

  const messages = [
    "Đang phân tích cấu trúc ảnh...",
    "Đang xóa các vết xước và bụi bẩn...",
    "Đang tái tạo chi tiết khuôn mặt...",
    "Đang cân bằng màu sắc tự nhiên...",
    "Sắp hoàn tất, đang tinh chỉnh độ sắc nét..."
  ];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError("Vui lòng chọn một tệp hình ảnh.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Dung lượng ảnh không được vượt quá 10MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadstart = () => setState(AppState.UPLOADING);
    reader.onload = async () => {
      const base64 = reader.result as string;
      setError(null);
      setState(AppState.PROCESSING);
      
      let msgIdx = 0;
      const msgInterval = setInterval(() => {
        setLoadingMessage(messages[msgIdx % messages.length]);
        msgIdx++;
      }, 3000);

      try {
        const restored = await restoreImage(base64);
        setResult({
          original: base64,
          restored,
          timestamp: Date.now()
        });
        setState(AppState.COMPLETED);
      } catch (err: any) {
        setError(err.message || "Không thể phục hồi ảnh này. Thử lại sau.");
        setState(AppState.ERROR);
      } finally {
        clearInterval(msgInterval);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setState(AppState.IDLE);
    setResult(null);
    setError(null);
  };

  const downloadImage = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.restored;
    link.download = `restored-photo-${result.timestamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-5xl flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-600/30">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            AI Photo Restore
          </h1>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <Button variant="ghost" onClick={() => setShowInfo(true)} className="px-3 py-2 text-sm">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="hidden sm:inline">Thông tin</span>
          </Button>
          <Button variant="secondary" onClick={() => setShowDonate(true)} className="px-3 py-2 text-sm border-blue-500/30 text-blue-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            <span className="hidden sm:inline">Ủng hộ</span>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-4xl flex flex-col items-center">
        {state === AppState.IDLE && (
          <section className="text-center mt-12 mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h2 className="text-4xl md:text-6xl font-extrabold mb-6 leading-tight">
              Phục hồi những <br />
              <span className="text-blue-500">Kỷ niệm Quý giá</span>
            </h2>
            <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
              Biến những bức ảnh cũ thành ảnh sắc nét chỉ trong vài giây với công nghệ Gemini AI được Chauvadut tùy chỉnh.
            </p>

            <div className="relative group max-w-sm mx-auto">
              <label className="cursor-pointer">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative bg-slate-900 border border-slate-800 p-10 rounded-2xl transition-all duration-300 group-hover:border-blue-500/50 flex flex-col items-center">
                  <div className="w-16 h-16 bg-blue-600/10 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <span className="text-white font-semibold text-lg">Tải ảnh lên để bắt đầu</span>
                  <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                </div>
              </label>
            </div>
          </section>
        )}

        {state === AppState.PROCESSING && (
          <div className="flex flex-col items-center py-20 text-center">
            <div className="w-24 h-24 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mb-8"></div>
            <h3 className="text-2xl font-bold text-white mb-2">Đang phục hồi ảnh...</h3>
            <p className="text-blue-400 font-medium">{loadingMessage}</p>
          </div>
        )}

        {state === AppState.COMPLETED && result && (
          <div className="w-full animate-in fade-in duration-500">
            <div className="flex justify-between items-end mb-6">
              <h2 className="text-2xl font-bold text-white">Kết quả</h2>
              <div className="flex gap-2">
                <Button onClick={handleReset} variant="secondary">Thử lại</Button>
                <Button onClick={downloadImage} variant="primary">Tải xuống</Button>
              </div>
            </div>
            <ImageComparison before={result.original} after={result.restored} />
          </div>
        )}

        {state === AppState.ERROR && (
          <div className="bg-red-900/20 border border-red-500/50 p-8 rounded-2xl text-center">
            <p className="text-red-300 mb-6">{error}</p>
            <Button onClick={handleReset} variant="secondary">Quay lại</Button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl mt-auto pt-16 pb-8 border-t border-slate-800 flex justify-between items-center">
        <p className="text-slate-500 text-sm">© 2024 Phục Hồi Ảnh AI - Chauvadut</p>
      </footer>

      {/* Modal Thông tin */}
      <Modal isOpen={showInfo} onClose={() => setShowInfo(false)} title="Thông tin ứng dụng">
        <div className="space-y-4">
          <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700">
            <p className="text-slate-300">
              Phần mềm được phát triển bởi <span className="text-blue-400 font-bold">Chauvadut</span>.
            </p>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">
            Sử dụng mô hình AI Gemini 2.5 Flash mạnh mẽ nhất để xử lý ảnh cũ mờ xước thành ảnh sắc nét. 
            Mọi dữ liệu hình ảnh của bạn đều được xử lý an toàn và riêng tư.
          </p>
        </div>
      </Modal>

      {/* Modal Donate thiết kế theo hình mẫu */}
      <Modal isOpen={showDonate} onClose={() => setShowDonate(false)} title="Ủng hộ tác giả">
        <div className="flex flex-col items-center">
          {/* Card QR theo mẫu */}
          <div className="w-full max-w-[320px] bg-[#f0f8ff] rounded-3xl p-6 flex flex-col items-center shadow-inner relative overflow-hidden">
            {/* Hiệu ứng sóng mờ phía sau */}
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
               <svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
                 <path d="M0,160 C120,200 280,120 400,160 L400,400 L0,400 Z" fill="#0056d2"></path>
               </svg>
            </div>
            
            {/* Mã QR với viền xanh đậm */}
            <div className="bg-[#0036ce] p-2.5 rounded-[32px] mb-6 shadow-lg z-10">
              <div className="bg-white p-2 rounded-[24px] relative">
                <img 
                  src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=CHAU%20VA%20DUT" 
                  alt="QR Code" 
                  className="w-48 h-48 md:w-56 md:h-56 rounded-lg"
                />
                {/* Logo trung tâm giả lập */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full flex items-center justify-center border-4 border-[#e6f0ff] shadow-md">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                     <svg className="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
                  </div>
                </div>
              </div>
            </div>

            <h2 className="text-[#002663] text-2xl font-extrabold tracking-tight mb-4 z-10">CHAU VA DUT</h2>
            
            {/* Hàng logo ngân hàng giả lập */}
            <div className="flex items-center gap-1.5 mb-6 px-4 py-2 bg-white/50 rounded-full border border-blue-100 z-10">
               <div className="w-10 h-6 bg-emerald-500 rounded flex items-center justify-center text-[8px] text-white font-bold">ZaloPay</div>
               <div className="w-8 h-6 bg-blue-800 rounded flex items-center justify-center text-[8px] text-white font-bold">MB</div>
               <div className="w-8 h-6 bg-red-600 rounded flex items-center justify-center text-[8px] text-white font-bold">BIDV</div>
               <div className="w-8 h-6 bg-blue-600 rounded-full flex items-center justify-center text-[8px] text-white font-bold">Viettin</div>
               <div className="w-8 h-6 bg-orange-500 rounded flex items-center justify-center text-[8px] text-white font-bold">VIB</div>
               <span className="text-[10px] font-bold text-slate-700 ml-1">50+</span>
            </div>

            <p className="text-[#002663] text-sm font-medium z-10">QR nhận tiền từ mọi ứng dụng chuyển tiền</p>
          </div>
          
          <p className="text-slate-500 text-xs mt-6 text-center italic">Cảm ơn bạn đã ủng hộ Chauvadut để duy trì server!</p>
        </div>
      </Modal>
    </div>
  );
};

export default App;
