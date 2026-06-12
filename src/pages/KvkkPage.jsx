import React from "react";
import { ShieldCheck, Eye, Lock, FileText } from "lucide-react";

export function KvkkPage() {
  return (
    <article className="kvkk-container">
      <header className="kvkk-header">
        <ShieldCheck size={48} className="kvkk-icon" aria-hidden="true" />
        <h1>KVKK ve Aydınlatma Metni</h1>
        <p>Kişisel Verilerin Korunması Kanunu Kapsamında Aydınlatma Metni</p>
      </header>

      <section className="kvkk-content">
        <div className="kvkk-section">
          <h2>1. Veri Sorumlusu</h2>
          <p>
            Vesta Emeklilik Ön Analiz Platformu ("Vesta") olarak, kullanıcılarımızın kişisel verilerinin güvenliğine ve gizliliğine büyük önem veriyoruz. Kişisel verileriniz, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca aşağıda açıklanan kapsamda işlenmektedir.
          </p>
        </div>

        <div className="kvkk-section">
          <h2>2. İşlenen Kişisel Verileriniz ve İşleme Amaçları</h2>
          <p>
            Platformumuzda sunduğumuz emeklilik ön analizi hizmetlerinden faydalanabilmeniz amacıyla aşağıdaki verileriniz işlenmektedir:
          </p>
          <ul>
            <li><strong>Kimlik ve İletişim Bilgileri:</strong> Google OAuth ile giriş yapılması durumunda e-posta adresiniz ve ad-soyad bilgileriniz.</li>
            <li><strong>Sigortalılık ve Emeklilik Bilgileri:</strong> Sigorta başlangıç tarihiniz, sigorta kapsamınız (4A/4B/4C), prim gün sayınız, engellilik veya maluliyet oranı bilgileriniz.</li>
            <li><strong>Yüklenen Belgeler:</strong> SGK hizmet dökümü, sağlık kurulu raporu veya SGK ret kararı belgelerinde yer alan bilgiler.</li>
          </ul>
          <p>
            Bu veriler, yalnızca yapay zeka destekli emeklilik ön değerlendirme raporunun oluşturulması, size özel yasal yol haritasının çizilmesi ve sorularınızın cevaplanması amacıyla işlenmektedir.
          </p>
        </div>

        <div className="kvkk-section">
          <h2>3. Veri Güvenliği ve Saklama Politikası</h2>
          <div className="kvkk-security-alert">
            <Lock size={20} aria-hidden="true" />
            <span>
              <strong>Kritik Uyarı:</strong> Yüklediğiniz hizmet dökümleri, sağlık kurulu raporları ve diğer belgeler analiz işlemi tamamlandıktan hemen sonra veya en geç 15 dakika içerisinde sunucularımızdan tamamen silinir. Belgelerin kalıcı olarak saklanması veya üçüncü taraflarla paylaşılması kesinlikle söz konusu değildir.
            </span>
          </div>
        </div>

        <div className="kvkk-section">
          <h2>4. Veri Sahibi Olarak Haklarınız</h2>
          <p>
            KVKK'nın 11. maddesi uyarınca veri sorumlusuna başvurarak kendinizle ilgili; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, verilerinizin aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme ve silinmesini talep etme haklarına sahipsiniz.
          </p>
        </div>
      </section>
    </article>
  );
}
