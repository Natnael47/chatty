import { useState, useEffect, useRef } from 'react';
import { Pencil, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';

interface EditMessageModalProps {
  currentContent: string;
  onSave: (content: string) => void;
  onCancel: () => void;
}

export default function EditMessageModal({ currentContent, onSave, onCancel }: EditMessageModalProps) {
  const [content, setContent] = useState(currentContent);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleSubmit = () => {
    const trimmed = content.trim();
    if (!trimmed || trimmed === currentContent) {
      onCancel();
      return;
    }
    setSaving(true);
    onSave(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      <Card className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pencil className="size-4 text-muted-foreground" />
            <CardTitle className="text-base">Edit message</CardTitle>
          </div>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="size-4" />
          </Button>
        </CardHeader>

        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="edit-message">Message</Label>
            <Input
              ref={inputRef}
              id="edit-message"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
                if (e.key === 'Escape') onCancel();
              }}
            />
          </div>
        </CardContent>

        <CardFooter className="justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!content.trim() || saving || content.trim() === currentContent}>
            {saving ? <><Loader2 className="mr-1.5 size-4 animate-spin" /> Saving...</> : 'Save'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
