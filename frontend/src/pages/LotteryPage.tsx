import styles from './LotteryPage.module.css'

export function LotteryPage() {
  return (
    <article className={styles.doc}>
      <header className={styles.hero}>
        <h1 className={styles.heroTitle}>Lottery Search System</h1>
        <p className={styles.heroSub}>Design Proposal</p>
      </header>

      {/* ── THE PROBLEM ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>The Problem</h2>
        <p>
          We have <strong>1 million lottery tickets</strong>, each one is a
          6-digit number like <code>042831</code> or <code>999000</code>.
        </p>
        <p>
          Users can search using a <strong>wildcard pattern</strong>. The{' '}
          <code>*</code> symbol means "any digit". For example:
        </p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Pattern</th>
              <th>Meaning</th>
              <th>Example matches</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>****23</code>
              </td>
              <td>Ends with 23</td>
              <td>000023, 481523, 999923</td>
            </tr>
            <tr>
              <td>
                <code>1****5</code>
              </td>
              <td>Starts with 1, ends with 5</td>
              <td>100005, 123455, 199995</td>
            </tr>
            <tr>
              <td>
                <code>123***</code>
              </td>
              <td>Starts with 123</td>
              <td>123000, 123456, 123999</td>
            </tr>
          </tbody>
        </table>
        <p>
          The tricky part:{' '}
          <strong>
            if two users search at the same time, they must not get the same
            ticket
          </strong>
          . One ticket → one user, always.
        </p>
      </section>

      {/* ── THE BIG PICTURE ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>The Big Picture</h2>
        <p>Think of the whole system in three steps:</p>
        <div className={styles.steps}>
          <div className={styles.step}>
            <span className={styles.stepNum}>1</span>
            <div>
              <strong>Find</strong> — which tickets match the wildcard pattern?
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>2</span>
            <div>
              <strong>Claim</strong> — grab one of those tickets, making sure
              nobody else takes the same one.
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>3</span>
            <div>
              <strong>Reserve</strong> — hold it for the user for 5 minutes. If
              they don't confirm, release it back.
            </div>
          </div>
        </div>
      </section>

      {/* ── STORAGE CHOICE ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>Where We Store the Tickets — Redis</h2>

        <p>Why Redis is the right choice here:</p>
        <ul className={styles.list}>
          <li>
            <strong>Speed</strong> — Everything lives in RAM. Reads and writes
            take under 1 millisecond.
          </li>
          <li>
            <strong>Single-threaded</strong> — Redis handles one command at a
            time. This naturally prevents two users from grabbing the same
            ticket simultaneously — no extra "locking" code needed.
          </li>
          <li>
            <strong>Built-in Set operations</strong> — Redis has a command
            called <code>SINTERSTORE</code> that finds the overlap between two
            groups of tickets in one shot.
          </li>
          <li>
            <strong>Built-in expiry (TTL)</strong> — We can tell Redis "delete
            this key after 5 minutes". Perfect for releasing abandoned
            reservations automatically.
          </li>
        </ul>

        <p>
          We also keep <strong>PostgreSQL</strong> as a permanent record. Redis
          is fast but it lives in memory — if the server restarts, data is gone.
          Postgres keeps the authoritative history of every ticket ever
          assigned.
        </p>

        <pre
          className={styles.code}
        >{`Fast path (milliseconds):   User → API → Redis
Permanent record:           API  → PostgreSQL  (written after confirmation)`}</pre>
      </section>

      {/* ── HOW WE FIND TICKETS ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>How We Find Matching Tickets Fast</h2>

        <h3 className={styles.h3}>
          The Index: One drawer per (position, digit) pair
        </h3>
        <p>
          Before the system opens to users, we pre-build{' '}
          <strong>60 index groups</strong> (6 positions × 10 digits). Each group
          contains all tickets that have a specific digit at a specific
          position.
        </p>

        <pre
          className={styles.code}
        >{`Index group "position 0 = 1"  →  { 100000, 123456, 199999, 112233, ... }
Index group "position 5 = 3"  →  { 000003, 100003, 523443, ... }
Index group "position 4 = 2"  →  { 000020, 012345, 999920, ... }

  60 groups total. Each holds about 100,000 tickets (1M ÷ 10 digits)
  Built once at startup. Takes ~2-5 seconds.`}</pre>

        <h3 className={styles.h3}>Searching with a pattern — step by step</h3>
        <p>
          Let's say a user searches for <code>****23</code> (ends with 23):
        </p>
        <div className={styles.steps}>
          <div className={styles.step}>
            <span className={styles.stepNum}>1</span>
            <div>
              <strong>Find the fixed positions:</strong> position 4 = '2',
              position 5 = '3'
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>2</span>
            <div>
              <strong>Open those two index drawers</strong> and keep only
              tickets that appear in both:
              <pre
                className={styles.codeInline}
              >{`tickets ending in *2*  ∩  tickets ending in **3
→  { 000023, 481523, 720023, ... }`}</pre>
              This is one Redis command: <code>SINTERSTORE</code>. Takes ~1 ms
              even for 1M tickets.
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>3</span>
            <div>
              <strong>Remove already-taken tickets</strong> — intersect the
              result with our "available tickets" group to filter out ones
              already reserved.
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>4</span>
            <div>
              <strong>Claim one ticket</strong> — explained in the next section.
            </div>
          </div>
        </div>
      </section>

      {/* ── NO DUPLICATES ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>
          How We Prevent Two Users Getting the Same Ticket
        </h2>

        <h3 className={styles.h3}>SPOP — atomic grab</h3>
        <p>
          <code>SPOP</code> is a Redis command that{' '}
          <strong>
            removes a member from a set and returns it in one atomic step
          </strong>
          . There is no gap between "check if available" and "remove it" where
          another request could sneak in.
        </p>
        <pre
          className={styles.code}
        >{`Two users search for "****23" at exactly the same time:

  User A: SPOP matching_tickets  →  gets "481523"   ✓
  User B: SPOP matching_tickets  →  gets "720023"   ✓  (different ticket!)

  "481523" is gone from the set before User B's command runs.
  No duplicate. No lock. No coordination code.`}</pre>

        <h3 className={styles.h3}>What if no tickets are left?</h3>
        <p>
          <code>SPOP</code> on an empty set returns nothing. The API responds
          with "no tickets available for this pattern". Clean and simple.
        </p>

        <h3 className={styles.h3}>Abandoned reservations</h3>
        <p>
          Each claimed ticket gets a <strong>5-minute timer (TTL)</strong> in
          Redis. If the user doesn't confirm their purchase within 5 minutes,
          the reservation expires automatically — no manual cleanup needed. A
          background worker detects the expiry and puts the ticket back into the
          available pool.
        </p>
        <pre className={styles.code}>{`User claims ticket 481523:
  reservation:481523 = "user-abc"   ← expires in 5 minutes

User confirms purchase:
  → write to PostgreSQL permanently
  → delete the reservation key

User abandons (does nothing for 5 min):
  → Redis auto-deletes reservation:481523
  → background worker adds 481523 back to available_tickets`}</pre>
      </section>

      {/* ── PERFORMANCE ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>Performance</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Step</th>
              <th>How long</th>
              <th>Calculation</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Build indexes (startup, once)</td>
              <td>~2–5 seconds</td>
              <td>
                1M tickets × 6 positions = <strong>6M insert ops</strong>. Redis
                pipeline handles ~1–3M ops/sec → 6M ÷ 1.5M ≈ 4 s
              </td>
            </tr>
            <tr>
              <td>Parse the pattern</td>
              <td>&lt;0.01 ms</td>
              <td>
                Read 6 characters, no loops — <strong>O(1)</strong>, constant
                time regardless of ticket count
              </td>
            </tr>
            <tr>
              <td>Find matching tickets (SINTERSTORE)</td>
              <td>~1–3 ms</td>
              <td>
                <strong>O(N)</strong> where N = smaller set (~100k). In-memory
                at ~100M ops/sec → 100,000 ÷ 100,000,000 ≈ <strong>1 ms</strong>
              </td>
            </tr>
            <tr>
              <td>Claim a ticket (SPOP)</td>
              <td>&lt;0.1 ms</td>
              <td>
                <strong>O(1)</strong> — removes one element from a hash set,
                size-independent. ~0.05 ms typical
              </td>
            </tr>
            <tr>
              <td>
                <strong>Total per user request</strong>
              </td>
              <td>
                <strong>~2–5 ms</strong>
              </td>
              <td>
                0.01 + 1–3 + 0.05 + network ≈{' '}
                <strong>~2–5 ms end-to-end</strong>. Under the 10 ms target
              </td>
            </tr>
          </tbody>
        </table>

        <h3 className={styles.h3}>Memory footprint</h3>
        <pre
          className={styles.code}
        >{`60 index groups × ~100,000 tickets each × ~50 bytes per entry (Redis set overhead)
  = 60 × 100,000 × 50 = 300,000,000 bytes  ≈  300 MB

Available pool set (1M tickets × 50 bytes)  ≈   50 MB

Total Redis memory needed:  ~350 MB
A standard Redis instance with 512 MB RAM handles this comfortably.`}</pre>

        <h3 className={styles.h3}>Throughput capacity</h3>

        <h3 className={styles.h3}>
          Step 1 — How many searches can one Redis handle?
        </h3>
        <pre
          className={styles.code}
        >{`Redis is single-threaded: it processes one command at a time.

  Each full search = ~2 ms of Redis processing time
  In 1 second (1,000 ms):

    1,000 ms ÷ 2 ms = 500 searches per second

  This is the hard ceiling for a single Redis server.
  No matter how many API servers we add, Redis is the bottleneck.`}</pre>

        <h3 className={styles.h3}>
          Step 2 — Adding more API servers doesn't help (alone)
        </h3>
        <pre
          className={styles.code}
        >{`If we add 3 API servers, all 3 still talk to the same Redis.

  API Server 1 → Redis  ┐
  API Server 2 → Redis  ├─  Redis still processes 1 at a time
  API Server 3 → Redis  ┘

  Result: still 500 searches/sec. API servers are NOT the bottleneck.
  They just queue their requests at the Redis door.`}</pre>

        <h3 className={styles.h3}>
          Step 3 — Sharding splits the work across multiple Redis instances
        </h3>
        <pre
          className={styles.code}
        >{`Split the ticket pool across N Redis shards. Each shard owns a slice.

  Example: 3 shards, tickets divided by first digit:
    Shard A: tickets starting with 0, 1, 2, 3  (≈ 400k tickets)
    Shard B: tickets starting with 4, 5, 6     (≈ 300k tickets)
    Shard C: tickets starting with 7, 8, 9     (≈ 300k tickets)

  Now each shard handles its own searches independently:
    Shard A: 500 searches/sec
    Shard B: 500 searches/sec
    Shard C: 500 searches/sec
    ─────────────────────────
    Total:  1,500 searches/sec  (3×)

  Formula:  throughput = 500 × number of shards`}</pre>

        <h3 className={styles.h3}>Step 4 — How many shards do we need?</h3>
        <pre className={styles.code}>{`Target throughput ÷ 500 = shards needed

  For   1,000 searches/sec  →  1,000 ÷ 500 =  2 shards
  For   5,000 searches/sec  →  5,000 ÷ 500 = 10 shards
  For  10,000 searches/sec  → 10,000 ÷ 500 = 20 shards

  Each shard is a separate Redis server (~350 MB RAM).
  20 shards × 350 MB = 7 GB total — affordable on modern cloud infrastructure.`}</pre>

        <h3 className={styles.h3}>
          Step 5 — Handling sudden spikes with a queue
        </h3>
        <pre
          className={styles.code}
        >{`Problem: a flash sale brings 5,000 users in 1 second but we only have 4 shards (2,000/sec capacity).

Solution: add a request queue in front of Redis.

  Users → Queue (Kafka / RabbitMQ) → Redis shards (at their own pace)
                    │
                    └─ absorbs the spike, drains within seconds

  Users get a "your ticket is being claimed, please wait..." message.
  No requests are dropped. No duplicate tickets. Queue drains in:
    5,000 requests ÷ 2,000/sec = 2.5 seconds of extra wait`}</pre>

        <p>
          A single Redis server handles{' '}
          <strong>~500 atomic searches/sec</strong>. Each shard added increases
          capacity by another 500/sec — scale exactly as much as we need.
        </p>
      </section>

      {/* ── ARCHITECTURE ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>System Architecture</h2>
        <pre className={styles.code}>{`
  1,000 users searching at once
          │
          ▼
    Load Balancer          ← spreads traffic across API servers
     /    |    \\
  API1  API2  API3         ← stateless servers, any can handle any request
     \\    |    /
          ▼
       Redis               ← single source of truth for ticket availability
          │                  (fast, atomic, in-memory)
          │  write after confirmed purchase
          ▼
      PostgreSQL            ← permanent record of all assignments
`}</pre>
        <p>
          The API servers are <strong>stateless</strong> — they don't store
          anything locally. All the "who has which ticket" state lives in Redis.
          This means we can add more API servers at any time without changing
          anything else.
        </p>
      </section>

      {/* ── WHY NOT ALTERNATIVES ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>Why Not Other Approaches?</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Approach</th>
              <th>Problem</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Search directly in PostgreSQL</td>
              <td>
                A <code>LIKE '%23'</code> query on 1M rows does a full table
                scan. With 1,000 concurrent users this saturates the database in
                seconds. Also, preventing duplicates requires row-level locks
                which cause queuing and slow everything down.
              </td>
            </tr>
            <tr>
              <td>Search in application memory (each server)</td>
              <td>
                Each API server would have its own copy of the data. Two servers
                could hand out the same ticket without knowing about each other.
                We'd need a distributed lock — complex and slow.
              </td>
            </tr>
            <tr>
              <td>Pre-compute every possible pattern result</td>
              <td>
                There are 10^6 possible patterns. Storing a pre-computed list
                for each would take hundreds of gigabytes and become stale the
                moment a ticket is claimed.
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* ── SUMMARY ── */}
      <section className={styles.section}>
        <h2 className={styles.h2}>Summary</h2>
        <div className={styles.summary}>
          <p>
            We store all 1 million tickets in <strong>Redis</strong> and
            pre-build 60 index groups — one for each (position, digit) pair.
            When a user searches with a wildcard pattern, we find the matching
            tickets by intersecting the relevant index groups (fast, in-memory).
            We then use Redis's <strong>SPOP command</strong> to atomically
            remove and return one ticket from the result — because Redis is
            single-threaded, it's physically impossible for two users to get the
            same ticket. The claimed ticket is held for{' '}
            <strong>5 minutes</strong>; if the user doesn't confirm, it's
            automatically released back to the pool. Confirmed purchases are
            written permanently to
            <strong> PostgreSQL</strong>.
          </p>
        </div>
      </section>
    </article>
  )
}
