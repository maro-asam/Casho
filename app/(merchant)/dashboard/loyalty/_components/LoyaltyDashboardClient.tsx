"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Gift, Settings, Users, Plus, Minus } from "lucide-react";
import { Unavailable } from "@/components/saas-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UpdateLoyaltySettingsAction, AdjustCustomerPointsAction } from "@/actions/store/loyalty.actions";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";

type Settings = {
  loyaltyEnabled: boolean;
  loyaltyPointsPerEGP: number;
  loyaltyPointsValuePiasters: number;
  loyaltyMinRedemption: number;
} | null;

type Customer = {
  id: string;
  phone: string;
  name: string | null;
  points: number;
  createdAt: Date;
  _count: { orders: number };
};

export default function LoyaltyDashboardClient({
  settings,
  customers,
}: {
  settings: Settings;
  customers: Customer[];
}) {
  const [isPending, startTransition] = useTransition();
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [adjustPoints, setAdjustPoints] = useState(0);
  const [adjustDesc, setAdjustDesc] = useState("");

  function handleSaveSettings(fd: FormData) {
    startTransition(async () => {
      const res = await UpdateLoyaltySettingsAction(fd);
      if (res.success) toast.success(trv(res.message));
      else toast.error(trv(res.message));
    });
  }

  function handleAdjust(customerId: string, sign: 1 | -1) {
    if (!adjustPoints || adjustPoints <= 0) { toast.error(tr("أدخل عدد نقاط")); return; }
    startTransition(async () => {
      const res = await AdjustCustomerPointsAction(customerId, sign * adjustPoints, adjustDesc || tr("تعديل يدوي"));
      if (res.success) { toast.success(trv(res.message)); setAdjustingId(null); setAdjustPoints(0); setAdjustDesc(""); }
      else toast.error(trv(res.message));
    });
  }

  return (
    <Tabs defaultValue="settings" dir={tdir()}>
      <TabsList className="mb-4">
        <TabsTrigger value="settings" className="gap-1.5">
          <Settings className="size-3.5" />
          {tr("الإعدادات")}
        </TabsTrigger>
        <TabsTrigger value="customers" className="gap-1.5">
          <Users className="size-3.5" />
          {tr("العملاء ({0})", customers.length)}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="settings">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="size-5 text-primary" />
              {tr("إعدادات برنامج الولاء")}
            </CardTitle>
            <CardDescription>
              {tr("حدد كيف يكسب العملاء النقاط وكيف يستردونها")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={handleSaveSettings} className="space-y-6">
              <div className="flex items-center gap-3">
                <Switch
                  id="loyaltyEnabled"
                  name="loyaltyEnabled"
                  defaultChecked={settings?.loyaltyEnabled ?? false}
                />
                <Label htmlFor="loyaltyEnabled" className="text-[15px] font-medium">
                  {tr("تفعيل نظام النقاط")}
                </Label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>{tr("نقاط لكل جنيه مصري")}</Label>
                  <Input
                    name="loyaltyPointsPerEGP"
                    type="number"
                    min="0.1"
                    step="0.1"
                    defaultValue={settings?.loyaltyPointsPerEGP ?? 1}
                   
                  />
                  <p className="text-[13px] text-muted-foreground">{tr("مثال: 1 = نقطة لكل جنيه")}</p>
                </div>
                <div className="space-y-1.5">
                  <Label>{tr("قيمة النقطة (مليم)")}</Label>
                  <Input
                    name="loyaltyPointsValuePiasters"
                    type="number"
                    min="1"
                    step="1"
                    defaultValue={settings?.loyaltyPointsValuePiasters ?? 1}
                   
                  />
                  <p className="text-[13px] text-muted-foreground">{tr("1 نقطة = كم مليم خصم")}</p>
                </div>
                <div className="space-y-1.5">
                  <Label>{tr("الحد الأدنى للاسترداد (نقطة)")}</Label>
                  <Input
                    name="loyaltyMinRedemption"
                    type="number"
                    min="1"
                    step="1"
                    defaultValue={settings?.loyaltyMinRedemption ?? 100}
                   
                  />
                  <p className="text-[13px] text-muted-foreground">{tr("أقل عدد نقاط يمكن استردادها")}</p>
                </div>
              </div>

              <Button type="submit" disabled={isPending}>
                {tr("حفظ الإعدادات")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="customers">
        <Card>
          <CardContent className="-my-6 p-0">
            {customers.length === 0 ? (
              <Unavailable icon={Users} title={tr("لا يوجد عملاء بعد")} description={tr("سيظهر هنا العملاء الذين لديهم نقاط بعد أول طلب")} className="py-10" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-start">{tr("العميل")}</TableHead>
                    <TableHead className="text-start">{tr("الرقم")}</TableHead>
                    <TableHead className="text-start">{tr("الطلبات")}</TableHead>
                    <TableHead className="text-start">{tr("النقاط")}</TableHead>
                    <TableHead className="text-start">{tr("إجراءات")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <>
                      <TableRow key={customer.id}>
                        <TableCell className="font-medium">{customer.name || "—"}</TableCell>
                        <TableCell className="text-muted-foreground font-mono text-[15px]">{customer.phone}</TableCell>
                        <TableCell>{customer._count.orders}</TableCell>
                        <TableCell>
                          <span className="font-semibold tabular-nums">{customer.points.toLocaleString("ar")}</span>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[13px]"
                            onClick={() => setAdjustingId(adjustingId === customer.id ? null : customer.id)}
                          >
                            {tr("تعديل")}
                          </Button>
                        </TableCell>
                      </TableRow>
                      {adjustingId === customer.id && (
                        <TableRow key={`adjust-${customer.id}`}>
                          <TableCell colSpan={5} className="bg-muted/20">
                            <div className="flex flex-wrap items-center gap-2 p-2">
                              <Input
                                type="number"
                                min="1"
                                placeholder={tr("عدد النقاط")}
                                value={adjustPoints || ""}
                                onChange={(e) => setAdjustPoints(Number(e.target.value))}
                                className="w-32"
                              />
                              <Input
                                placeholder={tr("السبب (اختياري)")}
                                value={adjustDesc}
                                onChange={(e) => setAdjustDesc(e.target.value)}
                                className="w-48"
                              />
                              <Button size="sm" className="gap-1" onClick={() => handleAdjust(customer.id, 1)} disabled={isPending}>
                                <Plus className="size-3.5" />{" "}{tr("إضافة")}
                              </Button>
                              <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleAdjust(customer.id, -1)} disabled={isPending}>
                                <Minus className="size-3.5" />{" "}{tr("خصم")}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
