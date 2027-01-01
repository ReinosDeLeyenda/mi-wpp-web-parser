window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_2170", {
  opcode: "OP_2170",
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
      title: "SMSG_SPELL_DELAYED [2170 / 0x087A] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
