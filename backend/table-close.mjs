// All orders in the submitted table snapshot are closed atomically, or none are.
// A newly arrived order, a version change, or an unpriced/unconfirmed item forces review.
const stripped="trim(CASE WHEN lower(trim(table_number)) LIKE 'mesa %' THEN substr(trim(table_number),6) ELSE trim(table_number) END)";
const tableKeySql="CASE WHEN "+stripped+"<>'' AND "+stripped+" NOT GLOB '*[^0-9]*' THEN CAST(CAST("+stripped+" AS INTEGER) AS TEXT) ELSE lower("+stripped+") END";
export const openTableSql=`SELECT * FROM orders WHERE day=? AND mode='table' AND status<>'cancelled' AND NOT(status='completed' AND paid=1) AND (${tableKeySql})=? ORDER BY created_at`;
export const closeTableSql=`WITH open_orders AS MATERIALIZED (
 SELECT id,version,status,paid,unpriced FROM orders
 WHERE day=? AND mode='table' AND status<>'cancelled' AND NOT(status='completed' AND paid=1) AND (${tableKeySql})=?
), expected AS MATERIALIZED (
 SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.version') AS version FROM json_each(?)
), guard AS MATERIALIZED (
 SELECT 1 FROM (SELECT COUNT(*) AS n FROM open_orders) WHERE n=? AND n>0
 AND NOT EXISTS (SELECT 1 FROM open_orders o LEFT JOIN expected e ON e.id=o.id AND e.version=o.version WHERE e.id IS NULL OR o.status='new' OR o.unpriced=1)
 AND NOT EXISTS (SELECT 1 FROM expected e LEFT JOIN open_orders o ON o.id=e.id AND o.version=e.version WHERE o.id IS NULL)
)
UPDATE orders SET status='completed',payment=CASE WHEN paid=1 THEN payment ELSE ? END,paid=1,version=version+1
WHERE id IN (SELECT id FROM open_orders) AND EXISTS(SELECT 1 FROM guard)`;

export const allOpenTablesSql=`SELECT * FROM orders WHERE day=? AND mode='table' AND status<>'cancelled' AND NOT(status='completed' AND paid=1) ORDER BY table_number,created_at`;
