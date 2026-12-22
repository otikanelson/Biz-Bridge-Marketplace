import { useState } from 'react';
import { imageSrc, initials } from '../../utils/format';

export default function Avatar({ src, name, size = 40 }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };
  if (src && !failed) {
    return <img src={imageSrc(src)} alt="" style={style} onError={() => setFailed(true)} className="rounded-full object-cover bg-gray-100 shrink-0" />;
  }
  return (
    <span style={style} className="rounded-full bg-gray-800 text-white flex items-center justify-center font-semibold shrink-0" aria-hidden>
      <span style={{ fontSize: size * 0.38 }}>{initials(name)}</span>
    </span>
  );
}
