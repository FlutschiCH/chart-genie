import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Share2, Search, UserPlus, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useApiConfig } from "@/lib/api-config";

interface User {
  id: string;
  name: string;
  email: string;
  username?: string;
}

interface ShareProjectDialogProps {
  projectId: string;
  projectName: string;
}

export function ShareProjectDialog({
  projectId,
  projectName,
}: ShareProjectDialogProps) {
  const { apiBase } = useApiConfig();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);

  const searchUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `${apiBase}/users/search?q=${encodeURIComponent(searchQuery)}`,
        {
          credentials: "include",
        },
      );
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error("Failed to search users", error);
    } finally {
      setIsSearching(false);
    }
  };

  const shareProject = async (userEmail: string) => {
    setSharing(userEmail);
    try {
      const response = await fetch(`${apiBase}/projects/${projectId}/share`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: userEmail,
          target_email: userEmail,
          role: "editor",
        }),
      });

      if (response.ok) {
        toast({
          title: "Project Shared",
          description: `Project has been shared with ${userEmail}.`,
        });
      } else {
        const data = await response.json();
        toast({
          title: "Error",
          description: data.error || "Failed to share project",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error sharing project", error);
      toast({
        title: "Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setSharing(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          title="Share Project"
        >
          <Share2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share {projectName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <form onSubmit={searchUsers} className="flex gap-2">
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Button type="submit" disabled={isSearching}>
              <Search className="h-4 w-4" />
            </Button>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-2 border rounded-md"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate">
                    {user.name || user.username}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => shareProject(user.email)}
                  disabled={sharing === user.email}
                  className="ml-2 shrink-0"
                >
                  {sharing === user.email ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4 mr-2" />
                  )}
                  Share
                </Button>
              </div>
            ))}
            {users.length === 0 && searchQuery && !isSearching && (
              <div className="flex flex-col items-center gap-3 py-4">
                <p className="text-center text-sm text-muted-foreground">
                  No users found.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => shareProject(searchQuery)}
                  disabled={sharing === searchQuery}
                >
                  {sharing === searchQuery ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4 mr-2" />
                  )}
                  Share with {searchQuery}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
