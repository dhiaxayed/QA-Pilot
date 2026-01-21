"use client";

import { useActionState, useEffect, useState } from "react";
import {
  User,
  Bell,
  Shield,
  Key,
  Globe,
  Trash2,
  Save,
  Github,
  Webhook,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { updateProfileAction, changePasswordAction } from "@/app/actions/auth";
import {
  createApiKeyAction,
  createWebhookAction,
  deleteWebhookAction,
  disconnectGitHubAction,
  revokeApiKeyAction,
  updateNotificationsAction,
} from "@/app/actions/settings";
import type {
  ApiKey,
  NotificationSettings,
  Webhook as WebhookType,
} from "@/lib/settings";

type NotificationSettingsClient = Omit<NotificationSettings, "updated_at"> & {
  updated_at: string;
};

type ApiKeyClient = Omit<ApiKey, "created_at" | "last_used_at"> & {
  created_at: string;
  last_used_at: string | null;
};

type WebhookClient = Omit<WebhookType, "created_at"> & { created_at: string };

interface SettingsClientProps {
  user: {
    name: string;
    email: string;
    company: string;
    timezone: string;
    plan: string;
    githubUsername: string | null;
    githubConnected: boolean;
  };
  notifications: NotificationSettingsClient;
  apiKeys: ApiKeyClient[];
  webhooks: WebhookClient[];
  sessionExpiresAt: string | null;
}

export default function SettingsClient({
  user,
  notifications,
  apiKeys,
  webhooks,
  sessionExpiresAt,
}: SettingsClientProps) {
  const [timezone, setTimezone] = useState(user.timezone);
  const [notificationState, setNotificationState] = useState({
    emailTestComplete: notifications.email_test_complete,
    emailCoverageDrops: notifications.email_coverage_drops,
    emailWeeklyDigest: notifications.email_weekly_digest,
    slackTestComplete: notifications.slack_test_complete,
    slackCoverageDrops: notifications.slack_coverage_drops,
    prComments: notifications.pr_comments,
  });

  const [profileState, profileAction, profilePending] = useActionState(
    updateProfileAction,
    {}
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changePasswordAction,
    {}
  );
  const [notificationsState, notificationsAction, notificationsPending] =
    useActionState(updateNotificationsAction, {});
  const [apiKeyState, apiKeyAction, apiKeyPending] = useActionState(
    createApiKeyAction,
    {}
  );
  const [webhookState, webhookAction, webhookPending] = useActionState(
    createWebhookAction,
    {}
  );

  const [apiKeyDialogOpen, setApiKeyDialogOpen] = useState(false);
  const [webhookDialogOpen, setWebhookDialogOpen] = useState(false);

  useEffect(() => {
    if (apiKeyState?.success) {
      setApiKeyDialogOpen(false);
    }
  }, [apiKeyState]);

  useEffect(() => {
    if (webhookState?.success) {
      setWebhookDialogOpen(false);
    }
  }, [webhookState]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and preferences
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="profile" className="gap-2">
            <User className="h-4 w-4" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
          <TabsTrigger value="api" className="gap-2">
            <Key className="h-4 w-4" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="integrations" className="gap-2">
            <Webhook className="h-4 w-4" />
            Integrations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your account details and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form action={profileAction} className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      name="name"
                      defaultValue={user.name}
                      className="bg-secondary border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      defaultValue={user.email}
                      className="bg-secondary border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company">Company</Label>
                    <Input
                      id="company"
                      name="company"
                      defaultValue={user.company}
                      className="bg-secondary border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <input type="hidden" name="timezone" value={timezone} />
                    <Select value={timezone} onValueChange={setTimezone}>
                      <SelectTrigger className="bg-secondary border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="America/New_York">
                          Eastern Time (ET)
                        </SelectItem>
                        <SelectItem value="America/Chicago">
                          Central Time (CT)
                        </SelectItem>
                        <SelectItem value="America/Denver">
                          Mountain Time (MT)
                        </SelectItem>
                        <SelectItem value="America/Los_Angeles">
                          Pacific Time (PT)
                        </SelectItem>
                        <SelectItem value="Europe/London">
                          London (GMT)
                        </SelectItem>
                        <SelectItem value="Europe/Paris">
                          Paris (CET)
                        </SelectItem>
                        <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {profileState?.error && (
                  <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {profileState.error}
                  </p>
                )}
                {profileState?.success && (
                  <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
                    Profile updated.
                  </p>
                )}

                <div className="flex justify-end">
                  <Button className="gap-2" disabled={profilePending}>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-card border-border border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Irreversible actions for your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">Delete Account</p>
                  <p className="text-sm text-muted-foreground">
                    Permanently delete your account and all associated data
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="gap-2">
                      <Trash2 className="h-4 w-4" />
                      Delete Account
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-card border-border">
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Are you absolutely sure?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently
                        delete your account and remove all data from our
                        servers.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Delete Account
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <form action={notificationsAction} className="space-y-6">
            <input
              type="hidden"
              name="email_test_complete"
              value={notificationState.emailTestComplete ? "on" : ""}
            />
            <input
              type="hidden"
              name="email_coverage_drops"
              value={notificationState.emailCoverageDrops ? "on" : ""}
            />
            <input
              type="hidden"
              name="email_weekly_digest"
              value={notificationState.emailWeeklyDigest ? "on" : ""}
            />
            <input
              type="hidden"
              name="slack_test_complete"
              value={notificationState.slackTestComplete ? "on" : ""}
            />
            <input
              type="hidden"
              name="slack_coverage_drops"
              value={notificationState.slackCoverageDrops ? "on" : ""}
            />
            <input
              type="hidden"
              name="pr_comments"
              value={notificationState.prComments ? "on" : ""}
            />

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Email Notifications</CardTitle>
                <CardDescription>
                  Configure when to receive email notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">
                      Test Generation Complete
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Receive an email when test generation finishes
                    </p>
                  </div>
                  <Switch
                    checked={notificationState.emailTestComplete}
                    onCheckedChange={(checked) =>
                      setNotificationState((prev) => ({
                        ...prev,
                        emailTestComplete: checked,
                      }))
                    }
                  />
                </div>
                <Separator className="bg-border" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">
                      Coverage Drops
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Alert when coverage drops below threshold
                    </p>
                  </div>
                  <Switch
                    checked={notificationState.emailCoverageDrops}
                    onCheckedChange={(checked) =>
                      setNotificationState((prev) => ({
                        ...prev,
                        emailCoverageDrops: checked,
                      }))
                    }
                  />
                </div>
                <Separator className="bg-border" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Weekly Digest</p>
                    <p className="text-sm text-muted-foreground">
                      Receive a weekly summary of test activity
                    </p>
                  </div>
                  <Switch
                    checked={notificationState.emailWeeklyDigest}
                    onCheckedChange={(checked) =>
                      setNotificationState((prev) => ({
                        ...prev,
                        emailWeeklyDigest: checked,
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Slack Notifications</CardTitle>
                <CardDescription>
                  Configure Slack integration notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">
                      Test Generation Complete
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Post to Slack when tests are generated
                    </p>
                  </div>
                  <Switch
                    checked={notificationState.slackTestComplete}
                    onCheckedChange={(checked) =>
                      setNotificationState((prev) => ({
                        ...prev,
                        slackTestComplete: checked,
                      }))
                    }
                  />
                </div>
                <Separator className="bg-border" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">
                      Coverage Alerts
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Alert channel when coverage changes significantly
                    </p>
                  </div>
                  <Switch
                    checked={notificationState.slackCoverageDrops}
                    onCheckedChange={(checked) =>
                      setNotificationState((prev) => ({
                        ...prev,
                        slackCoverageDrops: checked,
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>GitHub Notifications</CardTitle>
                <CardDescription>
                  Configure GitHub PR comment settings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">PR Comments</p>
                    <p className="text-sm text-muted-foreground">
                      Post test results and coverage as PR comments
                    </p>
                  </div>
                  <Switch
                    checked={notificationState.prComments}
                    onCheckedChange={(checked) =>
                      setNotificationState((prev) => ({
                        ...prev,
                        prComments: checked,
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {notificationsState?.error && (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {notificationsState.error}
              </p>
            )}
            {notificationsState?.success && (
              <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
                {notificationsState.message || "Saved notification settings."}
              </p>
            )}

            <div className="flex justify-end">
              <Button disabled={notificationsPending}>Save Preferences</Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>Change your account password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={passwordAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current Password</Label>
                  <Input
                    id="current-password"
                    name="currentPassword"
                    type="password"
                    className="bg-secondary border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    name="newPassword"
                    type="password"
                    className="bg-secondary border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm New Password</Label>
                  <Input
                    id="confirm-password"
                    name="confirmPassword"
                    type="password"
                    className="bg-secondary border-border"
                  />
                </div>

                {passwordState?.error && (
                  <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {passwordState.error}
                  </p>
                )}
                {passwordState?.success && (
                  <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
                    Password updated.
                  </p>
                )}

                <Button disabled={passwordPending}>Update Password</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Sessions</CardTitle>
              <CardDescription>
                Your current active session information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Globe className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      Current session
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Expires{" "}
                      {sessionExpiresAt
                        ? formatDistanceToNow(new Date(sessionExpiresAt), {
                            addSuffix: true,
                          })
                        : "soon"}
                    </p>
                  </div>
                </div>
                <Badge className="bg-primary/20 text-primary border-0">
                  Active
                </Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>API Keys</CardTitle>
                <CardDescription>
                  Manage API keys for programmatic access
                </CardDescription>
              </div>
              <Dialog open={apiKeyDialogOpen} onOpenChange={setApiKeyDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Key className="h-4 w-4" />
                    Create New Key
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-border">
                  <DialogHeader>
                    <DialogTitle>Create API Key</DialogTitle>
                    <DialogDescription>
                      Provide a descriptive name for your key.
                    </DialogDescription>
                  </DialogHeader>
                  <form action={apiKeyAction} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="api-key-name">Key Name</Label>
                      <Input
                        id="api-key-name"
                        name="name"
                        placeholder="Production API Key"
                        required
                      />
                    </div>
                    {apiKeyState?.error && (
                      <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {apiKeyState.error}
                      </p>
                    )}
                    <Button className="w-full" disabled={apiKeyPending}>
                      Create Key
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-4">
              {apiKeyState?.plainTextKey && (
                <div className="rounded-lg border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
                  Copy this API key now. You won&apos;t be able to see it again:
                  <div className="mt-2 rounded bg-background px-2 py-1 font-mono text-foreground">
                    {apiKeyState.plainTextKey}
                  </div>
                </div>
              )}

              {apiKeys.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No API keys created yet.
                </p>
              )}

              {apiKeys.map((key) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 p-4"
                >
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">{key.name}</p>
                    <div className="flex items-center gap-4">
                      <code className="rounded bg-background px-2 py-1 font-mono text-sm text-muted-foreground">
                        {key.key_prefix}********
                      </code>
                      <span className="text-sm text-muted-foreground">
                        Created{" "}
                        {formatDistanceToNow(new Date(key.created_at), {
                          addSuffix: true,
                        })}
                      </span>
                      {key.last_used_at && (
                        <span className="text-sm text-muted-foreground">
                          Last used{" "}
                          {formatDistanceToNow(new Date(key.last_used_at), {
                            addSuffix: true,
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                  <form action={revokeApiKeyAction.bind(null, key.id)}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive bg-transparent"
                    >
                      Revoke
                    </Button>
                  </form>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Connected Services</CardTitle>
              <CardDescription>
                Manage your third-party integrations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 p-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-foreground">
                    <Github className="h-6 w-6 text-background" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">GitHub</p>
                    <p className="text-sm text-muted-foreground">
                      {user.githubConnected
                        ? `Connected as @${user.githubUsername || "github-user"}`
                        : "Not connected"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {user.githubConnected ? (
                    <>
                      <Badge className="bg-primary/20 text-primary border-0">
                        Connected
                      </Badge>
                      <form action={disconnectGitHubAction}>
                        <Button variant="outline" size="sm">
                          Disconnect
                        </Button>
                      </form>
                    </>
                  ) : (
                    <Button asChild>
                      <a href="/api/github/oauth/start?mode=connect&returnTo=/dashboard/settings">
                        Connect
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Webhooks</CardTitle>
                <CardDescription>
                  Configure webhooks for real-time event notifications
                </CardDescription>
              </div>
              <Dialog
                open={webhookDialogOpen}
                onOpenChange={setWebhookDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Webhook className="h-4 w-4" />
                    Add Webhook
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-border">
                  <DialogHeader>
                    <DialogTitle>Add Webhook</DialogTitle>
                    <DialogDescription>
                      Provide a URL and comma-separated events.
                    </DialogDescription>
                  </DialogHeader>
                  <form action={webhookAction} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="webhook-url">Webhook URL</Label>
                      <Input
                        id="webhook-url"
                        name="url"
                        placeholder="https://api.example.com/webhooks/testpilot"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="webhook-events">Events</Label>
                      <Input
                        id="webhook-events"
                        name="events"
                        placeholder="test.completed, coverage.changed"
                        required
                      />
                    </div>
                    {webhookState?.error && (
                      <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {webhookState.error}
                      </p>
                    )}
                    <Button className="w-full" disabled={webhookPending}>
                      Save Webhook
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-4">
              {webhooks.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No webhooks configured yet.
                </p>
              )}

              {webhooks.map((webhook) => (
                <div
                  key={webhook.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 p-4"
                >
                  <div className="space-y-1">
                    <code className="font-mono text-sm text-foreground">
                      {webhook.url}
                    </code>
                    <div className="flex items-center gap-2">
                      {webhook.events.map((event) => (
                        <Badge
                          key={event}
                          variant="outline"
                          className="text-xs"
                        >
                          {event}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-primary/20 text-primary border-0">
                      {webhook.status}
                    </Badge>
                    <form action={deleteWebhookAction.bind(null, webhook.id)}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive bg-transparent"
                      >
                        Delete
                      </Button>
                    </form>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
