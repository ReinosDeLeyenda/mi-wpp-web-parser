window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_36454", {
  opcode: "OP_36454",
  guessedName: "CMSG_AUTO_EQUIP_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["PackSlot", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_AUTO_EQUIP_ITEM [36454 / 0x8E66] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
