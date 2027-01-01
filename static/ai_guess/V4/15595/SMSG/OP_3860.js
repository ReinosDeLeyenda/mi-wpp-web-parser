window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_3860", {
  opcode: "OP_3860",
  guessedName: "SMSG_SET_MOVEMENT_ANIM_KIT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Guid", pg_9.formatted]); off = pg_9.offset;
    if (off + 2 > bytes.length) return null;
    fields.push(["AnimKit.dbc Id", ${readU16(bytes, off)}]); off += 2;
    return {
      title: "SMSG_SET_MOVEMENT_ANIM_KIT [3860 / 0x0F14] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
