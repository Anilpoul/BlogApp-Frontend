import {useRef, useState} from 'react';
import {FiBold, FiItalic, FiCode, FiType} from 'react-icons/fi';

function inline(line) {
  return line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part,i) => {
    if (!(i % 2)) return part;
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2,-2)}</strong>;
    if (part.startsWith('*')) return <em key={i}>{part.slice(1,-1)}</em>;
    return <code key={i}>{part.slice(1,-1)}</code>;
  });
}

export function Reading({text}) {
  return <div className="prose">{text.split(/\r?\n/).map((line,i) => line.startsWith('## ')
    ? <h2 key={i}>{inline(line.slice(3))}</h2> : <div key={i}>{inline(line)}<br/></div>)}</div>;
}

export default function Composer({initial = '',value,onChange}) {
  const [local,setLocal] = useState(initial);
  const text = value ?? local;
  const setText = onChange || setLocal;
  const [preview,setPreview] = useState(false);
  const input = useRef();
  function format(mark) {
    const {selectionStart:start, selectionEnd:end} = input.current;
    const heading = mark === '## ';
    const prefix = heading && start && text[start-1] !== '\n' ? '\n'+mark : mark;
    const value = text.slice(start,end) || (heading ? 'Heading' : 'text');
    const next = text.slice(0,start)+prefix+value+(heading ? '' : mark)+text.slice(end);
    if (next.length > 10000) return;
    setText(next);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(start+prefix.length,start+prefix.length+value.length);
    });
  }
  return <section className="composer">
    <label htmlFor="content">Content</label>
    <div className="tools">
      {[[FiType,'Heading','## '],[FiBold,'Bold','**'],[FiItalic,'Italic','*'],[FiCode,'Code','`']].map(([Icon,name,mark]) =>
        <button type="button" key={name} className="icon" title={name} aria-label={name}
          disabled={preview} onClick={() => format(mark)}><Icon/></button>)}
      <button className="btn ms-auto" type="button" disabled={!text} onClick={() => setPreview(!preview)}>{preview ? 'Edit' : 'Preview'}</button>
    </div>
    <textarea hidden={preview} id="content" ref={input} className="form-control" name="content" required rows={10}
      maxLength={10000} value={text} onChange={e => setText(e.target.value)}/>
    {preview && <Reading text={text}/>}
    <small>{text.length} / 10000</small>
  </section>;
}
