window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_19719", {
  opcode: "OP_19719",
  guessedName: "CMSG_EQUIPMENT_SET_DELETE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Set ID", pg_9.formatted]); off = pg_9.offset;
    return {
      title: "CMSG_EQUIPMENT_SET_DELETE [19719 / 0x4D07] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
