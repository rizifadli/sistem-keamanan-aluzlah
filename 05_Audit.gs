function audit_(actor,action,entity,entityId,detail){
  append_('AuditLog',{LogID:id_('LOG'),ActorID:actor?actor.UserID:'SYSTEM',ActorName:actor?actor.Nama:'SYSTEM',Action:action,Entity:entity,EntityID:entityId,Detail:clean_(detail,1000),CreatedAt:iso_()});
}
