import React from 'react';
import type { FC, ReactNode } from 'react';
import { Calendar, User, Activity, Globe, Code, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components';
import { cn } from '@/src/components';
import type { MockAuditLog } from '../mocks';

interface EntityChip {
  type: string;
  id?: string;
  label: string;
  icon: ReactNode;
  clickable?: boolean;
  name?: string;
}

interface AuditLogViewProps {
  log: MockAuditLog;
  activeTab: 'overview' | 'technical';
  entities: EntityChip[];
  onTabChange: (tab: 'overview' | 'technical') => void;
  onEntityClick: (entity: EntityChip) => void;
}

export const AuditLogView: FC<AuditLogViewProps> = ({
  log,
  activeTab,
  entities,
  onTabChange,
  onEntityClick,
}) => {
  const errors = log.details?.outputResult?.errors || [];

  return (
    <div className="space-y-6">
      <div className="flex border-b border-border">
        <button
          onClick={() => onTabChange('overview')}
          className={cn(
            'px-4 py-3 text-sm font-medium transition-all relative',
            activeTab === 'overview'
              ? 'text-primary'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Обзор
          {activeTab === 'overview' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
          )}
        </button>
        <button
          onClick={() => onTabChange('technical')}
          className={cn(
            'px-4 py-3 text-sm font-medium transition-all relative flex items-center gap-2',
            activeTab === 'technical'
              ? 'text-primary'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Code size={14} /> Технические данные
          {activeTab === 'technical' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
          )}
        </button>
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {log.status === 'error' && (
            <Card className="border-destructive/30 bg-destructive/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive text-base">
                  <AlertCircle size={18} />
                  Обнаружены ошибки выполнения
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {errors.length > 0 ? (
                    errors.map((err, i) => (
                      <li key={i} className="text-sm flex items-start gap-2 text-destructive">
                        <div className="h-5 flex items-center shrink-0">
                          <div className="w-1 h-1 rounded-full bg-destructive" />
                        </div>
                        <div>
                          <div className="font-medium leading-5">{err.message}</div>
                          {err.path && (
                            <div className="text-[10px] font-mono px-1 py-0.5 rounded mt-1 inline-block uppercase bg-destructive/20">
                              Path: {err.path.join('.')}
                            </div>
                          )}
                        </div>
                      </li>
                    ))
                  ) : (
                    <li className="text-sm text-destructive">Неизвестная ошибка сервера</li>
                  )}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <CardDescription className="mb-1">Дата и время</CardDescription>
                    <p className="text-sm font-medium text-foreground">{log.createdAt}</p>
                  </div>
                </div>

                {log.user && (
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <User size={18} />
                    </div>
                    <div>
                      <CardDescription className="mb-1">Пользователь</CardDescription>
                      <p className="text-sm font-medium text-foreground">{log.user.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{log.user.email}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <Activity size={18} />
                  </div>
                  <div>
                    <CardDescription className="mb-1">Операция</CardDescription>
                    <p className="text-sm font-medium text-foreground">
                      {log.operationDisplayName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                      {log.operationName}
                    </p>
                  </div>
                </div>

                {log.clubName && (
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <Globe size={18} />
                    </div>
                    <div>
                      <CardDescription className="mb-1">Клуб</CardDescription>
                      <p className="text-sm font-medium text-foreground">{log.clubName}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {entities.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Связанные сущности</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {entities.map((entity, idx) => {
                    const isClickable = entity.clickable !== false;

                    return isClickable ? (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onEntityClick(entity)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors py-1.5 px-3 text-xs font-semibold cursor-pointer focus:outline-none"
                      >
                        {entity.icon}
                        {entity.label}: {entity.name || entity.id}
                      </button>
                    ) : (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-full border border-muted bg-muted/50 text-muted-foreground py-1.5 px-3 text-xs font-semibold"
                      >
                        {entity.icon}
                        {entity.label}: {entity.name || entity.id}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Входные параметры</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="p-4 rounded-lg bg-muted text-xs overflow-x-auto font-mono">
                {JSON.stringify(log.details?.inputParams || {}, null, 2)}
              </pre>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Результат выполнения</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="p-4 rounded-lg bg-muted text-xs overflow-x-auto font-mono">
                {JSON.stringify(log.details?.outputResult || {}, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
