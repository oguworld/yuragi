import { useNavigate } from 'react-router-dom';
import { APP_NAME } from '../config/app';
import { URGENT_MEDICAL_SIGNS } from '../config/medicalSigns';
import { patchSettings } from '../db/settings';

export function Consent() {
  const navigate = useNavigate();

  async function handleAccept() {
    await patchSettings({ consentAcceptedAt: Date.now() });
    navigate('/', { replace: true });
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div style={{ maxWidth: 'var(--app-max-width)', width: '100%' }}>
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>{APP_NAME}をはじめる前に</h1>
        <p className="notice" style={{ marginBottom: 20 }}>
          続ける前に、以下の内容をご確認ください。
        </p>

        <section className="card">
          <h2 style={{ fontSize: 15, marginTop: 0 }}>これは診断・治療のためのアプリではありません</h2>
          <p style={{ margin: 0 }}>
            {APP_NAME}は、日々の症状を記録・振り返り、受診時に医師へ見せるためのアプリです。
            診断や治療方針の助言は行いません。気になる症状がある場合は、医療機関にご相談ください。
          </p>
        </section>

        <section className="card">
          <h2 style={{ fontSize: 15, marginTop: 0 }}>データは端末内のみに保存されます</h2>
          <p style={{ margin: 0 }}>
            記録した内容はこの端末のブラウザ内だけに保存され、サーバーには送信されません。
            ブラウザのデータを消去したり、端末を変更したりすると記録は失われます。
            設定画面からのバックアップ書き出しをおすすめします。
          </p>
        </section>

        <section className="card">
          <h2 style={{ fontSize: 15, marginTop: 0 }}>すぐ受診が必要なサイン</h2>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {URGENT_MEDICAL_SIGNS.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
          <p className="notice" style={{ marginBottom: 0 }}>
            これらに当てはまる場合は、記録を待たずに医療機関・救急へご相談ください。
          </p>
        </section>

        <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={handleAccept}>
          同意して始める
        </button>
      </div>
    </div>
  );
}
