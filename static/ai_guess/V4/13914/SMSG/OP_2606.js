window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_2606", {
  opcode: "OP_2606",
  guessedName: "SMSG_LOOT_LIST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Creature GUID", fg_9.formatted]); off = fg_9.offset;
    const pg_10 = readPackedGuid(bytes, off); if (!pg_10) return null;
    fields.push(["Master Loot GUID?", pg_11.formatted]); off = pg_11.offset;
    const pg_12 = readPackedGuid(bytes, off); if (!pg_12) return null;
    fields.push(["Looter GUID", pg_13.formatted]); off = pg_13.offset;
    return {
      title: "SMSG_LOOT_LIST [2606 / 0x0A2E] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
