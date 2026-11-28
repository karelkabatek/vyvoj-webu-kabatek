import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import { TextStyleKit } from '@tiptap/extension-text-style';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from 'lucide-react';
import { useNebula } from './NebulaProvider';

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onError: (message: string) => void;
};

const fonts = [
  { label: 'Bricolage Grotesque', value: 'Bricolage Grotesque' },
  { label: 'Arial', value: 'Arial' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Verdana', value: 'Verdana' },
  { label: 'Monospace', value: 'monospace' },
];

const sizes = [
  { label: 'Malé', value: '14px' },
  { label: 'Běžné', value: '16px' },
  { label: 'Větší', value: '20px' },
  { label: 'Velké', value: '28px' },
];

export function RichTextField({ id, value, onChange, onError }: Props) {
  const nebula = useNebula();
  const imageInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false, underline: false }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight,
      TextStyleKit.configure({ backgroundColor: false, lineHeight: false }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        id,
        class: 'nb-richtext-content',
        'aria-label': 'Text článku',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor: activeEditor }) => onChange(activeEditor.getHTML()),
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== value) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [editor, value]);

  const toggleLink = () => {
    if (!editor) return;
    const current = editor.getAttributes('link').href as string | undefined;
    const href = window.prompt('Vložte adresu odkazu', current ?? 'https://');
    if (href === null) return;
    const normalized = href.trim();
    if (!normalized) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(normalized)) {
      onError('Odkaz musí začínat https://, mailto:, tel:, / nebo #.');
      return;
    }
    editor.chain().focus().setLink({ href: normalized, target: '_blank', rel: 'noopener noreferrer' }).run();
  };

  const insertImage = async (file?: File) => {
    if (!file || !editor) return;
    if (!file.type.startsWith('image/')) {
      onError('Vyberte obrazový soubor.');
      return;
    }
    if (!nebula.config.upload) {
      onError('Úložiště médií není nakonfigurováno.');
      return;
    }
    setUploading(true);
    try {
      const src = await nebula.config.upload(file);
      const alt = window.prompt('Alternativní popis obrázku', file.name.replace(/\.[^.]+$/, '')) ?? '';
      editor.chain().focus().setImage({ src, alt }).run();
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : 'Obrázek se nepodařilo nahrát.');
    } finally {
      setUploading(false);
      if (imageInput.current) imageInput.current.value = '';
    }
  };

  const toolbarButton = (label: string, active: boolean, onClick: () => void, icon: ReactNode, disabled = false) => (
    <button
      key={label}
      type="button"
      className={'nb-rte-button' + (active ? ' is-active' : '')}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {icon}
    </button>
  );

  const currentBlock = editor?.isActive('heading', { level: 2 })
    ? 'h2'
    : editor?.isActive('heading', { level: 3 })
      ? 'h3'
      : 'paragraph';
  const textStyle = editor?.getAttributes('textStyle') ?? {};

  return (
    <div className="nb-richtext-editor" aria-label="Editor článku">
      <div className="nb-rte-toolbar" role="toolbar" aria-label="Formátování textu">
        <div className="nb-rte-group">
          <label className="sr-only" htmlFor={`${id}-block`}>Styl odstavce</label>
          <select
            id={`${id}-block`}
            className="nb-rte-select nb-rte-block-select"
            value={currentBlock}
            disabled={!editor}
            onChange={(event) => {
              if (!editor) return;
              const chain = editor.chain().focus();
              if (event.target.value === 'paragraph') chain.setParagraph().run();
              else chain.setHeading({ level: Number(event.target.value.slice(1)) as 2 | 3 }).run();
            }}
          >
            <option value="paragraph">Odstavec</option>
            <option value="h2">Nadpis 2</option>
            <option value="h3">Nadpis 3</option>
          </select>
          <label className="sr-only" htmlFor={`${id}-font`}>Typ písma</label>
          <select
            id={`${id}-font`}
            className="nb-rte-select nb-rte-font-select"
            value={textStyle.fontFamily ?? ''}
            disabled={!editor}
            onChange={(event) => {
              if (!editor) return;
              if (event.target.value) editor.chain().focus().setFontFamily(event.target.value).run();
              else editor.chain().focus().unsetFontFamily().run();
            }}
          >
            <option value="">Písmo</option>
            {fonts.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
          </select>
          <label className="sr-only" htmlFor={`${id}-size`}>Velikost písma</label>
          <select
            id={`${id}-size`}
            className="nb-rte-select nb-rte-size-select"
            value={textStyle.fontSize ?? ''}
            disabled={!editor}
            onChange={(event) => {
              if (!editor) return;
              if (event.target.value) editor.chain().focus().setFontSize(event.target.value).run();
              else editor.chain().focus().unsetFontSize().run();
            }}
          >
            <option value="">Velikost</option>
            {sizes.map((size) => <option key={size.value} value={size.value}>{size.label}</option>)}
          </select>
        </div>
        <div className="nb-rte-group">
          {toolbarButton('Tučně', !!editor?.isActive('bold'), () => editor?.chain().focus().toggleBold().run(), <Bold size={17} />)}
          {toolbarButton('Kurzíva', !!editor?.isActive('italic'), () => editor?.chain().focus().toggleItalic().run(), <Italic size={17} />)}
          {toolbarButton('Podtržení', !!editor?.isActive('underline'), () => editor?.chain().focus().toggleUnderline().run(), <UnderlineIcon size={17} />)}
          {toolbarButton('Přeškrtnutí', !!editor?.isActive('strike'), () => editor?.chain().focus().toggleStrike().run(), <Strikethrough size={17} />)}
          <label className="nb-rte-color" title="Barva textu">
            <span className="sr-only">Barva textu</span>
            <input
              type="color"
              aria-label="Barva textu"
              value={/^#[\da-f]{6}$/i.test(textStyle.color ?? '') ? textStyle.color : '#14130f'}
              disabled={!editor}
              onChange={(event) => editor?.chain().focus().setColor(event.target.value).run()}
            />
          </label>
        </div>
        <div className="nb-rte-group">
          {toolbarButton('Odrážkový seznam', !!editor?.isActive('bulletList'), () => editor?.chain().focus().toggleBulletList().run(), <List size={17} />)}
          {toolbarButton('Číslovaný seznam', !!editor?.isActive('orderedList'), () => editor?.chain().focus().toggleOrderedList().run(), <ListOrdered size={17} />)}
          {toolbarButton('Citace', !!editor?.isActive('blockquote'), () => editor?.chain().focus().toggleBlockquote().run(), <Quote size={17} />)}
        </div>
        <div className="nb-rte-group">
          {toolbarButton('Zarovnat vlevo', editor?.isActive({ textAlign: 'left' }) ?? false, () => editor?.chain().focus().setTextAlign('left').run(), <AlignLeft size={17} />)}
          {toolbarButton('Zarovnat na střed', editor?.isActive({ textAlign: 'center' }) ?? false, () => editor?.chain().focus().setTextAlign('center').run(), <AlignCenter size={17} />)}
          {toolbarButton('Zarovnat vpravo', editor?.isActive({ textAlign: 'right' }) ?? false, () => editor?.chain().focus().setTextAlign('right').run(), <AlignRight size={17} />)}
          {toolbarButton('Vložit odkaz', !!editor?.isActive('link'), toggleLink, <Link2 size={17} />)}
          {toolbarButton('Odebrat odkaz', false, () => editor?.chain().focus().unsetLink().run(), <Unlink size={17} />, !editor?.isActive('link'))}
          {toolbarButton('Vložit obrázek', false, () => imageInput.current?.click(), <ImagePlus size={17} />, uploading)}
          {toolbarButton('Zpět', false, () => editor?.chain().focus().undo().run(), <Undo2 size={17} />, !editor?.can().undo())}
          {toolbarButton('Znovu', false, () => editor?.chain().focus().redo().run(), <Redo2 size={17} />, !editor?.can().redo())}
        </div>
        <input
          ref={imageInput}
          className="nb-rte-file-input"
          type="file"
          accept="image/*"
          aria-label="Vybrat obrázek do článku"
          onChange={(event) => void insertImage(event.target.files?.[0])}
        />
      </div>
      {uploading && <div className="nb-rte-upload-status" role="status">Nahrávám obrázek…</div>}
      <EditorContent editor={editor} />
    </div>
  );
}
