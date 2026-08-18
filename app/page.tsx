"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function useTick(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export default function Home() {
  const notes = useQuery(api.notes.listNotes);
  const trash = useQuery(api.trash.listTrash);
  const createNote = useMutation(api.notes.createNote);
  const deleteNote = useMutation(api.notes.deleteNote);
  const restoreNote = useMutation(api.trash.restoreNote);
  const [text, setText] = useState("");
  const [trashError, setTrashError] = useState<string | null>(null);
  const now = useTick(1000);

  async function handleRestore(trashId: string) {
    setTrashError(null);
    try {
      await restoreNote({ trashId });
    } catch (err) {
      setTrashError(
        err instanceof ConvexError ? String(err.data) : "Could not restore this item."
      );
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 p-8">
      <div>
        <h1 className="text-2xl font-semibold">Trash Bin</h1>
        <p className="text-sm text-muted-foreground">
          A Convex Component for recoverable delete. Delete a note and it
          waits in the trash for 45 seconds before it&apos;s gone for good.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = text.trim();
              if (!trimmed) return;
              void createNote({ text: trimmed });
              setText("");
            }}
          >
            <input
              className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="New note..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <Button type="submit">Add</Button>
          </form>
          <ul className="flex flex-col gap-2">
            {notes?.map((note) => (
              <li
                key={note._id}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <span>{note.text}</span>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => void deleteNote({ noteId: note._id })}
                >
                  Delete
                </Button>
              </li>
            ))}
            {notes?.length === 0 && (
              <p className="text-sm text-muted-foreground">No notes yet.</p>
            )}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trash</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {trashError && (
            <p className="text-sm text-destructive">{trashError}</p>
          )}
          {trash?.map((item) => {
            const remainingSec = Math.max(
              0,
              Math.ceil((item.expiresAt - now) / 1000)
            );
            const expired = remainingSec <= 0;
            return (
              <div
                key={item._id}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span>{item.snapshot.text}</span>
                  <Badge variant={remainingSec <= 10 ? "destructive" : "secondary"}>
                    {expired ? "expiring…" : `${remainingSec}s left`}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  disabled={expired}
                  onClick={() => void handleRestore(item._id)}
                >
                  Restore
                </Button>
              </div>
            );
          })}
          {trash?.length === 0 && (
            <p className="text-sm text-muted-foreground">Trash is empty.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
