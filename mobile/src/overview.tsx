import { useState } from 'react';
import { Linking, View } from 'react-native';
import type { AssessmentsListResponse, AssignmentsListResponse, AttendanceStats, ResourcesListResponse, TimetableEntry, TopicsListResponse } from '../../shared/api';
import { computeMasteryRecords } from '../../frontend/src/gurugraph/intelligence/mastery';
import { normalizeLearningSignals } from '../../frontend/src/gurugraph/signals/normalize';
import { classesForToday, pendingAssignments, toClock } from './academic';
import type { Request } from './api';
import { Feedback } from './planner';
import { Action, Card, Copy, Field, Heading } from './ui';
import { useRecord, useWrite } from './useRecord';

export function Home({ api, name, openPlanner }: { api: Request; name?: string | null; openPlanner: () => void }) {
  const timetable = useRecord<{ entries: TimetableEntry[] }>(api, '/api/timetable');
  const assignments = useRecord<AssignmentsListResponse>(api, '/api/assignments?status=pending');
  const attendance = useRecord<AttendanceStats>(api, '/api/attendance/stats');
  const topics = useRecord<TopicsListResponse>(api, '/api/topics');
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const today = timetable.data && classesForToday(timetable.data.entries, now);
  const nextExam = topics.data?.topics.filter(t => t.examDate && Date.parse(t.examDate) >= new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime())
    .sort((a, b) => Date.parse(a.examDate!) - Date.parse(b.examDate!))[0];
  return <>
    <Copy muted>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</Copy>
    <Heading>{greeting}{name ? `, ${name}` : ''}</Heading>
    <Card title="Today’s classes"><Feedback record={timetable} />
      {today && (today.classes.length ? today.classes.map(entry => <Copy key={entry.id} muted={today.next?.id !== entry.id}>{toClock(entry.startMinute)} · {entry.subject}{entry.location ? ` · ${entry.location}` : ''}</Copy>) : <Copy muted>No classes scheduled today.</Copy>)}
      <Action title="Open planner" onPress={openPlanner} />
    </Card>
    <Card title="Pending assignments"><Feedback record={assignments} />
      {assignments.data && (assignments.data.assignments.length ? pendingAssignments(assignments.data.assignments).slice(0, 4).map(a => <Copy key={a.id}>{a.title}{a.dueDate ? ` · ${new Date(a.dueDate).toLocaleDateString()}` : ''}</Copy>) : <Copy muted>No pending assignments.</Copy>)}
    </Card>
    <Card title="Overall attendance"><Feedback record={attendance} />
      {attendance.data && <Copy>{attendance.data.totalClasses ? `${attendance.data.overallPercentage} · ${attendance.data.totalPresent} of ${attendance.data.totalClasses} classes` : 'Record attendance to see your percentage.'}</Copy>}
    </Card>
    <Card title="Upcoming exams"><Feedback record={topics} />{topics.data && <Copy>{nextExam?.examDate ? `${nextExam.title} · ${new Date(nextExam.examDate).toLocaleDateString()}` : 'No upcoming exams in your loaded topics.'}</Copy>}</Card>
  </>;
}

export function Vault({ api }: { api: Request }) {
  const notes = useRecord<TopicsListResponse>(api, '/api/topics');
  const resources = useRecord<ResourcesListResponse>(api, '/api/resources');
  const launch = useWrite(() => {});
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<string>();
  const topicList = notes.data?.topics.filter(t => matches(filter, t.title, t.subject, t.notes)) ?? [];
  const files = resources.data?.resources.filter(r => matches(filter, r.name)) ?? [];
  return <><Heading>Vault</Heading><Field label="Search loaded notes and files" value={filter} onChangeText={setFilter} />
    <Card title="Topic notes"><Feedback record={notes} />
      {notes.data && !topicList.length && <Copy muted>No matching topics.</Copy>}
      {topicList.map(t => <View key={t.id} style={{ gap: 6 }}>
        <Action title={`${t.title} · ${t.subject}`} secondary onPress={() => setSelected(selected === t.id ? undefined : t.id)} />
        {selected === t.id && <Copy>{t.notes || 'This topic has no notes yet.'}</Copy>}
      </View>)}
    </Card>
    <Card title="Files"><Feedback record={resources} />{launch.error && <Copy error>{launch.error}</Copy>}
      {resources.data && !files.length && <Copy muted>No matching files.</Copy>}
      {files.map(file => <View key={file.id} style={{ gap: 4 }}><Copy>{file.name}</Copy>
        {file.downloadUrl ? <Action title={`Open ${file.name}`} secondary disabled={launch.saving} onPress={() => void launch.write(async () => {
          const fresh = await api<{ downloadUrl: string | null }>(`/api/resources/${encodeURIComponent(file.id)}`);
          if (!fresh.downloadUrl?.startsWith('https://')) throw new Error('A secure download link is unavailable.');
          await Linking.openURL(fresh.downloadUrl);
        })} /> : <Copy muted>Open this file in the web Vault.</Copy>}
      </View>)}
    </Card>
  </>;
}

function matches(query: string, ...fields: string[]) {
  const needle = query.trim().toLowerCase();
  return fields.some(field => field.toLowerCase().includes(needle));
}

export function Insights({ api }: { api: Request }) {
  const topics = useRecord<TopicsListResponse>(api, '/api/topics');
  const results = useRecord<AssessmentsListResponse>(api, '/api/assessments');
  const now = new Date().toISOString();
  const mastery = topics.data && results.data && !topics.error && !results.error
    ? computeMasteryRecords(normalizeLearningSignals({ topics: topics.data.topics, assessments: results.data.assessments }, now), now)
    : [];
  const subjects = mastery.filter(record => record.scope === 'subject');
  return <><Heading>Insights</Heading>
    <Card title="Estimated mastery">
      <Feedback record={topics} /><Feedback record={results} />
      <Copy muted>GuruGraph estimates use your loaded topics and assessments.</Copy>
      {!!topics.data && !!results.data && subjects.length === 0 && <Copy muted>Add study topics and record assessments to see estimates.</Copy>}
      {subjects.map(record => <View key={record.key} style={{ gap: 3 }}><Copy>{record.label} · {record.level.replaceAll('_', ' ')}</Copy><Copy muted>{record.evidenceCount} qualifying observations · {record.confidence} confidence</Copy></View>)}
    </Card>
    <Card title="Recorded assessments">
      {results.data && results.data.assessments.length === 0 && <Copy muted>No assessments recorded.</Copy>}
      {results.data?.assessments.map(result => <Copy key={result.id}>{result.title} · {result.score}/{result.maxScore}</Copy>)}
    </Card>
  </>;
}
