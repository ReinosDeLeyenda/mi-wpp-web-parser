window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_20277", {
  opcode: "OP_20277",
  guessedName: "CMSG_LOOT_MASTER_GIVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Loot GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    const fg_12 = readFullGuid(bytes, off); if (!fg_12) return null;
    fields.push(["Player GUID", fg_13.formatted]); off = fg_13.offset;
    return {
      title: "CMSG_LOOT_MASTER_GIVE [20277 / 0x4F35] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
