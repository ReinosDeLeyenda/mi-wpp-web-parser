window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_6867", {
  opcode: "OP_6867",
  guessedName: "SMSG_SPELL_DELAYED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Caster GUID", pg_9.formatted]); off = pg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Delay Time", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_SPELL_DELAYED [6867 / 0x1AD3] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
