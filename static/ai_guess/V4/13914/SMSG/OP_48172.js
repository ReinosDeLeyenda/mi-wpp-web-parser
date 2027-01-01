window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_48172", {
  opcode: "OP_48172",
  guessedName: "SMSG_MOUNT_SPECIAL_ANIM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_MOUNT_SPECIAL_ANIM [48172 / 0xBC2C] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
