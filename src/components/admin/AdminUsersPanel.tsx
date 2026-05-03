import { useState, useEffect, useCallback } from "react";
import { useApiConfig } from "@/lib/api-config";
import { Loader2, AlertCircle, Trash2, Save, Search, Eye } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

interface AdminUser {
  id: string;
  email: string;
  role: string;
  subscription_status: string;
  subscription_plan: string;
  total_tokens: number;
  total_prompts: number;
  created_at?: string;
}

const AdminUsersPanel = () => {
  const { apiBase } = useApiConfig();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [availableRoles, setAvailableRoles] = useState<string[]>(["user", "admin"]);
  const [editRole, setEditRole] = useState("");
  const [editTokens, setEditTokens] = useState("");
  const [editPlan, setEditPlan] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteUser, setDeleteUser] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewingUser, setViewingUser] = useState<AdminUser | null>(null);
  const [userActivity, setUserActivity] = useState<{recent_errors: any[], recent_usage: any[]} | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/users/`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch users");
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : data.users || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  const fetchRoles = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/auth/roles`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.roles) setAvailableRoles(data.roles);
      }
    } catch (e) {
      console.error("Failed to fetch roles", e);
    }
  }, [apiBase]);

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, [fetchUsers, fetchRoles]);

  const openEdit = (u: AdminUser) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditTokens(String(u.total_tokens ?? 0));
    setEditPlan(u.subscription_plan);
    setEditStatus(u.subscription_status);
  };

  const openView = async (u: AdminUser) => {
    setViewingUser(u);
    setUserActivity(null);
    setLoadingActivity(true);
    try {
      const res = await fetch(`${apiBase}/users/${u.id}/activity`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setUserActivity(data);
      }
    } catch (e) {
      console.error("Failed to fetch user activity", e);
    } finally {
      setLoadingActivity(false);
    }
  };

  const handleSave = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          role: editRole,
          total_tokens: Number(editTokens),
          subscription_plan: editPlan,
          subscription_status: editStatus,
        }),
      });
      if (!res.ok) throw new Error("Failed to update user");
      toast({ title: "User updated" });
      setEditingUser(null);
      fetchUsers();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    setDeleting(true);
    try {
      const res = await fetch(`${apiBase}/users/${deleteUser.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete user");
      toast({ title: "User deleted" });
      setDeleteUser(null);
      fetchUsers();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    // Optimistic UI update
    setUsers(users.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
    
    try {
      const res = await fetch(`${apiBase}/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) throw new Error("Failed to update role");
      toast({ title: "Role updated successfully" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
      fetchUsers(); // Revert local state on error
    }
  };

  const filtered = users.filter(
    (u) =>
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.id.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-border flex items-center gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Users
        </h2>
        <div className="flex-1" />
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by email or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchUsers}
          disabled={loading}
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Refresh"}
        </Button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-4 flex items-center gap-2 text-destructive text-sm">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No users found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Tokens</TableHead>
                <TableHead className="text-right">Prompts</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((u) => (
                <TableRow key={u.id} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => openView(u)}>
                  <TableCell className="font-mono text-xs max-w-[200px] truncate">
                    {u.email || u.id}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select
                      value={u.role}
                      onValueChange={(val) => handleRoleChange(u.id, val)}
                    >
                      <SelectTrigger className={`h-8 w-[120px] text-xs ${u.role === 'admin' ? 'border-primary/50 text-primary font-medium' : ''}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {availableRoles.map((r) => (
                          <SelectItem key={r} value={r} className="text-xs capitalize">
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs">
                    {u.subscription_plan}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        u.subscription_status === "active"
                          ? "default"
                          : "outline"
                      }
                      className="text-xs"
                    >
                      {u.subscription_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {(u.total_tokens ?? 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {(u.total_prompts ?? 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openView(u)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(u)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteUser(u)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ScrollArea>

      {/* View Details Dialog */}
      <Dialog
        open={!!viewingUser}
        onOpenChange={(o) => !o && setViewingUser(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>{viewingUser?.email || viewingUser?.id}</DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-1 pr-4 -mr-4">
            {loadingActivity ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-6 pb-4">
                {/* User Info */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 border border-border rounded-md bg-muted/20">
                  <div><span className="text-muted-foreground text-xs block uppercase tracking-wider">User ID</span><span className="text-sm font-mono">{viewingUser?.id}</span></div>
                  <div><span className="text-muted-foreground text-xs block uppercase tracking-wider">Email</span><span className="text-sm">{viewingUser?.email}</span></div>
                  <div><span className="text-muted-foreground text-xs block uppercase tracking-wider">Role</span><Badge variant="outline" className="mt-1">{viewingUser?.role}</Badge></div>
                  <div><span className="text-muted-foreground text-xs block uppercase tracking-wider">Plan</span><span className="text-sm capitalize">{viewingUser?.subscription_plan || 'None'}</span></div>
                  <div><span className="text-muted-foreground text-xs block uppercase tracking-wider">Total Tokens</span><span className="text-sm font-mono text-primary">{viewingUser?.total_tokens?.toLocaleString() || 0}</span></div>
                  <div><span className="text-muted-foreground text-xs block uppercase tracking-wider">Total Prompts</span><span className="text-sm font-mono">{viewingUser?.total_prompts?.toLocaleString() || 0}</span></div>
                </div>

                {/* Recent Usage */}
                <div>
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">Recent Prompts & Token Usage <Badge variant="secondary">{userActivity?.recent_usage?.length || 0}</Badge></h4>
                  {!userActivity?.recent_usage?.length ? (
                    <p className="text-xs text-muted-foreground italic border border-dashed rounded-md p-4 text-center">No recent usage found.</p>
                  ) : (
                    <div className="border border-border rounded-md divide-y divide-border">
                      {userActivity?.recent_usage?.map((u: any, i: number) => (
                        <div key={i} className="p-3 flex justify-between items-center hover:bg-muted/30 transition-colors">
                          <div className="flex gap-3 items-center">
                            <Badge variant="outline" className="text-[10px] font-mono">{u.model}</Badge>
                            <span className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleString()}</span>
                          </div>
                          <div className="font-mono text-xs text-right">
                            {u.prompts > 0 && <span className="mr-3 text-primary bg-primary/10 px-2 py-0.5 rounded">+{u.prompts} prompt</span>}
                            <span className="text-muted-foreground">{u.tokens?.toLocaleString()} tokens</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Errors */}
                <div>
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2 text-destructive">Recent Application Errors <Badge variant="destructive">{userActivity?.recent_errors?.length || 0}</Badge></h4>
                  {!userActivity?.recent_errors?.length ? (
                    <p className="text-xs text-muted-foreground italic border border-dashed rounded-md p-4 text-center">No recent errors recorded for this user.</p>
                  ) : (
                    <div className="border border-destructive/30 rounded-md divide-y divide-destructive/20 overflow-hidden">
                      {userActivity?.recent_errors?.map((e: any, i: number) => (
                        <div key={i} className="p-3 bg-destructive/5 text-sm space-y-2">
                          <div className="flex justify-between items-start">
                            <span className="font-medium text-destructive text-xs bg-destructive/10 px-2 py-0.5 rounded">{e.endpoint}</span>
                            <span className="text-xs text-muted-foreground/80">{new Date(e.created_at).toLocaleString()}</span>
                          </div>
                          <div className="p-2 bg-background/50 rounded border border-destructive/10">
                            <p className="text-xs font-mono break-all text-foreground/80 whitespace-pre-wrap">{e.error_message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </ScrollArea>
          <DialogFooter className="mt-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setViewingUser(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={!!editingUser}
        onOpenChange={(o) => !o && setEditingUser(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              {editingUser?.email || editingUser?.id}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium text-foreground">
                Role
              </label>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                {availableRoles.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Total Tokens
              </label>
              <Input
                type="number"
                value={editTokens}
                onChange={(e) => setEditTokens(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Subscription Plan
              </label>
              <Input
                value={editPlan}
                onChange={(e) => setEditPlan(e.target.value)}
                className="mt-1"
              placeholder="e.g., unlimited, byok, free"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Subscription Status
              </label>
              <Input
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="mt-1"
              placeholder="e.g., active, inactive"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={!!deleteUser}
        onOpenChange={(o) => !o && setDeleteUser(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold">
                {deleteUser?.email || deleteUser?.id}
              </span>
              ? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUser(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsersPanel;
