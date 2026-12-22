/* ===== وضع الصيانة / Maintenance mode =====
   لإيقاف اللعبة مؤقتاً: غيّر false إلى true واحفظ.
   لإعادة تشغيلها: أرجعها false.
   (للمطور فقط: أضف ?dev إلى الرابط لتجربة اللعبة أثناء الصيانة) */
//window.AB_MAINTENANCE = false;
window.AB_MAINTENANCE = true;

// الرسالة التي تظهر للزوار — يمكنك تعديلها
window.AB_MAINTENANCE_MSG = {
  ar: 'اللعبة تحت التحديث والتطوير الآن، نعود قريباً بإضافات جديدة!',
  en: 'The game is being updated right now. We will be back soon with new content!'
};
