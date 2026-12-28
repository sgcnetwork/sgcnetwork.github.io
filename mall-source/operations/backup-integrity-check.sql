-- Read-only integrity check; execute on source and isolated restored database.
select
 (select count(*) from elokishini.members where removed_at is null) members,
 (select count(*) from elokishini.products) products,
 (select count(*) from elokishini.orders) orders,
 (select count(*) from elokishini.payments) verified_payment_records,
 (select count(*) from elokishini.settlements) settlement_records,
 (select count(*) from elokishini.orders o where o.paymode='payfast' and not exists(select 1 from elokishini.payments p where p.order_id=o.id)) unmatched_paid_orders,
 (select count(*) from elokishini.payments p where p.order_id is not null and not exists(select 1 from elokishini.orders o where o.id=p.order_id)) unmatched_payments,
 (select count(*) from elokishini.orders o join elokishini.payments p on p.order_id=o.id where o.status='Delivered' and p.state='paid' and (select coalesce(sum(s.amount),0) from elokishini.settlements s where s.payment=p.id)<>p.gross) unbalanced_delivered_allocations;
