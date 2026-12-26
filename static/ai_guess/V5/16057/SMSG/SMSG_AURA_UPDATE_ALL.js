window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_AURA_UPDATE_ALL", {
  opcode: "SMSG_AURA_UPDATE_ALL",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "SMSG_AURA_UPDATE_ALL", hex: "0x0DDA",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "SMSG_AURA_UPDATE_ALL" || op === "0x0DDA");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Target GUID", r.readPackedGuid().str]);
      let idx = 0;
      while (r.remaining() >= 1) {
        if (r.remaining() === 4) { rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]); break; }
        const slot = r.readUint8();
        if (r.remaining() === 0) { rows.push([`[${idx}] Trailing Byte / End Marker`, slot]); break; }
        const spellId = r.readUint32();
        rows.push([`[${idx}] Slot`, slot], [`[${idx}] Spell ID`, spellId]);
        if (spellId > 0 && r.remaining() >= 3) {
          const flags = r.readUint8(), mask = r.readUint8(), level = r.readUint8();
          rows.push([`[${idx}] Flags`, "0x" + flags.toString(16).toUpperCase()], [`[${idx}] Effect Mask`, "0x" + mask.toString(16).toUpperCase()], [`[${idx}] Caster Level`, level]);
          if (r.remaining() >= 1) rows.push([`[${idx}] Charges`, r.readUint8()]);
          if (!(flags & 0x08) && r.remaining() >= 1) rows.push([`[${idx}] Caster GUID`, r.readPackedGuid().str]);
          if ((flags & 0x20) && r.remaining() >= 8) { rows.push([`[${idx}] Max Duration`, r.readInt32() + " ms"], [`[${idx}] Duration`, r.readInt32() + " ms"]); }
        }
        idx++;
      }
      return { title: "SMSG_AURA_UPDATE_ALL [0x0DDA] (V5 / Build 16057)", rows };
    }
  });
})();

});
